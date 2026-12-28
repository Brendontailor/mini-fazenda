/**
 * Levar a fazenda de um aparelho para outro sem conta e sem servidor:
 * o progresso viaja num código (comprimido e com conferência) ou num arquivo.
 * Receber guarda antes um backup automático da fazenda atual deste aparelho.
 */
import { saveGame, replaceGame } from "../systems/save.js";

const BACKUP_KEY = "mini-fazenda-save-backup-v1";
const PREFIX = "MF1.";

const validState = state => state && typeof state === "object" &&
  typeof state.coins === "number" && typeof state.level === "number" &&
  Array.isArray(state.plots) && Array.isArray(state.items);

/** Conferência simples do conteúdo: pega código cortado ou trocado. */
function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

const toBase64Url = bytes => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};
const fromBase64Url = text => {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
};

async function squeeze(bytes) {
  if (!("CompressionStream" in window)) return { alg: "raw", data: bytes };
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return { alg: "gzip", data: new Uint8Array(await new Response(stream).arrayBuffer()) };
}
async function unsqueeze(alg, bytes) {
  if (alg === "raw") return bytes;
  if (alg !== "gzip" || !("DecompressionStream" in window)) throw new Error("alg");
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Código de transferência da fazenda atual. */
export async function makeTransferCode(state) {
  const json = JSON.stringify(state);
  const { alg, data } = await squeeze(new TextEncoder().encode(json));
  const pack = { f: 1, at: new Date().toISOString(), alg, sum: checksum(json), data: toBase64Url(data) };
  return PREFIX + toBase64Url(new TextEncoder().encode(JSON.stringify(pack)));
}

/** Lê código, link com #fazenda= ou arquivo (novo ou cópia antiga). Null se não servir. */
export async function readTransfer(text) {
  try {
    let raw = String(text || "").trim();
    const link = raw.match(/#fazenda=([A-Za-z0-9._-]+)/);
    if (link) raw = decodeURIComponent(link[1]);
    if (raw.startsWith(PREFIX)) {
      const pack = JSON.parse(new TextDecoder().decode(fromBase64Url(raw.slice(PREFIX.length))));
      if (pack?.f !== 1 || typeof pack.data !== "string") return null;
      const json = new TextDecoder().decode(await unsqueeze(pack.alg, fromBase64Url(pack.data)));
      if (checksum(json) !== pack.sum) return null;
      const state = JSON.parse(json);
      return validState(state) ? { state, at: pack.at } : null;
    }
    const parsed = JSON.parse(raw);
    if (parsed?.format === "mini-fazenda-save-v1" && validState(parsed.state))
      return { state: parsed.state, at: parsed.exportedAt };
    return validState(parsed) ? { state: parsed, at: null } : null;
  } catch { return null; }
}

const summary = ({ state, at }) => {
  const planted = state.plots.filter(plot => plot?.crop || plot?.seed || plot?.plantedAt).length;
  const when = at ? ` de ${new Date(at).toLocaleString("pt-BR")}` : "";
  return `fazenda${when}: nível ${state.level}, ${state.coins} moedas e ${planted} canteiro(s) plantado(s)`;
};

export function createSaveTransfer({ getState, ask, notify }) {
  const $ = id => document.querySelector(id);
  const box = $("#transferBox"), code = $("#transferCode"), status = $("#transferStatus");
  const backupBtn = $("#restoreBackupBtn");
  let lastCode = "";

  function showBackup() {
    let backup = null;
    try { backup = JSON.parse(localStorage.getItem(BACKUP_KEY)); } catch { /* sem backup */ }
    backupBtn.hidden = !validState(backup?.state);
    if (!backupBtn.hidden)
      backupBtn.textContent = `↩️ Voltar ao backup automático (${new Date(backup.at).toLocaleString("pt-BR")})`;
    return backup;
  }

  async function receive(found) {
    if (!found) {
      notify("Não dá: esse código/arquivo não é uma fazenda da Mini Fazenda. A sua continua como está.", 3600);
      status.textContent = "❌ Código recusado. Nada foi apagado.";
      return;
    }
    if (!await ask(`Receber a ${summary(found)}? Ela troca a fazenda atual neste aparelho. Guardo um backup automático da atual antes.`, "Receber")) return;
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), state: getState() }));
    } catch { /* segue mesmo sem espaço para o backup */ }
    replaceGame(found.state);
  }

  $("#sendSaveBtn").addEventListener("click", async () => {
    saveGame(getState());
    lastCode = await makeTransferCode(getState());
    box.hidden = false;
    code.value = lastCode;
    code.readOnly = true;
    const fitsLink = lastCode.length <= 2400;
    $("#copyTransferBtn").hidden = false;
    $("#shareTransferBtn").hidden = !navigator.share;
    $("#linkTransferBtn").hidden = !fitsLink || location.protocol === "file:";
    status.textContent = fitsLink
      ? "📲 Copie o código ou o link e cole em “Receber” no outro aparelho."
      : "📦 A fazenda ficou grande demais para QR/link: use Compartilhar, copie o código ou baixe a cópia em arquivo.";
    code.select();
  });

  $("#receiveSaveBtn").addEventListener("click", () => {
    box.hidden = false;
    code.readOnly = false;
    code.value = "";
    code.placeholder = "Cole aqui o código ou o link recebido…";
    $("#copyTransferBtn").hidden = true;
    $("#shareTransferBtn").hidden = true;
    $("#linkTransferBtn").hidden = true;
    status.textContent = "Cole o código e toque em Conferir e receber. Ou restaure de um arquivo abaixo.";
    code.focus();
  });

  $("#confirmTransferBtn").addEventListener("click", async () => receive(await readTransfer(code.value)));
  $("#copyTransferBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(lastCode); notify("Código copiado! Cole no outro aparelho. 📲", 3200); }
    catch { code.select(); status.textContent = "Selecione o código e copie manualmente."; }
  });
  $("#linkTransferBtn").addEventListener("click", async () => {
    const link = `${location.origin}${location.pathname}#fazenda=${encodeURIComponent(lastCode)}`;
    try { await navigator.clipboard.writeText(link); notify("Link copiado! Abra no outro aparelho. 🔗", 3200); }
    catch { status.textContent = link; }
  });
  $("#shareTransferBtn").addEventListener("click", async () => {
    const file = new File([lastCode], "mini-fazenda-codigo.txt", { type: "text/plain" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Minha Mini Fazenda" });
      else await navigator.share({ title: "Minha Mini Fazenda", text: lastCode });
    } catch { /* a pessoa desistiu de compartilhar */ }
  });

  $("#exportSaveBtn").addEventListener("click", () => {
    saveGame(getState());
    const blob = new Blob([JSON.stringify({ format: "mini-fazenda-save-v1", exportedAt: new Date().toISOString(), state: getState() }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `mini-fazenda-copia-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    notify("Cópia da fazenda baixada! Guarde o arquivo onde quiser. 💾", 3200);
  });

  const fileInput = $("#importSaveFile");
  $("#importSaveBtn").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (file) receive(await readTransfer(await file.text()));
  });

  backupBtn.addEventListener("click", async () => {
    const backup = showBackup();
    if (backup && await ask(`Voltar à ${summary(backup)}? Ela troca a fazenda atual neste aparelho.`, "Voltar"))
      replaceGame(backup.state);
  });
  showBackup();

  // Link recebido (#fazenda=...): confere e pergunta antes de trocar.
  if (location.hash.includes("fazenda=")) {
    readTransfer(location.hash).then(found => {
      history.replaceState(null, "", location.pathname + location.search);
      if (found) receive(found);
    });
  }
}
