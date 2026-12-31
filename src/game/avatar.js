// Personagem em desenho animado, no espírito do avatar cabeçudo do Mini Fazenda
// original: cabeça grande, corpo pequeno, cor chapada viva. A arte mora em
// assets/personagens-desenho.webp (atlas 6x5, célula 200x256; 15 quadros por
// personagem: parado frente/perfil/costas e andar 4 quadros em cada direção).
//
// Fluidez manda: o atlas é aberto uma vez por sheetOf, cada visual do
// guarda-roupa vira uma cópia tingida guardada em cache, e por quadro é um
// único drawImage — nada de desenho vetorial nem alocação no caminho quente.
import { CONFIG } from "../config.js";
import { sheetOf } from "./sheet.js";

const CELL_W = 200, CELL_H = 256, COLS = 6, PER_CHARACTER = 15;
const DEFAULT_LOOK = { skin: "peach", hat: "strawhat", outfit: "overalls", boots: "leatherboots" };
// Roupa de cada peça: camisa e calça. A arte já vem de camiseta vermelha/rosa
// e calça azul; as outras peças são tinta por cima, no mesmo desenho.
const OUTFITS = {
  overalls: { man: ["#e23b2e", "#2e6fd8"], woman: ["#ef5b8a", "#2e6fd8"] },
  greenoveralls: { man: ["#f6ead2", "#3f9e4d"], woman: ["#f6ead2", "#3f9e4d"] },
  raincoat: { man: ["#ffc61a", "#2e6fd8"], woman: ["#ffc61a", "#2e6fd8"] },
  partyclothes: { man: ["#f28c28", "#5b8dd9"], woman: ["#e23b4e", "#e23b4e"] },
  cowboyclothes: { man: ["#7fb2e5", "#274b8f"], woman: ["#8fd0c2", "#274b8f"] }
};
const BOOTS = { leatherboots: "#8a5228", rubberboots: "#e23b2e", sneakers: "#2e6fd8", cowboyboots: "#8a4a20" };
const BASE = { shirt: { man: [237, 43, 36], woman: [247, 111, 165] }, pants: [47, 116, 181], boots: [178, 108, 56] };

const listeners = [];
const sheet = sheetOf("assets/personagens-desenho.webp", () => {
  base = null; variants.clear(); portraits.clear(); lastVariant = null;
  for (const fn of listeners) fn();
});
sheet.want();
/** Avisa quando o atlas chega, para retratos que pediram cedo demais. */
export function onAvatarReady(fn) { if (sheet.ready) fn(); else listeners.push(fn); }

let base = null;               // atlas aberto em canvas, para tingir
const variants = new Map();    // visual -> canvas tingido do atlas inteiro
let lastVariant = null;        // { character, skin, hat, outfit, boots, canvas }
const portraits = new Map();

function baseCanvas() {
  if (!sheet.ready) return null;
  if (!base) {
    base = document.createElement("canvas");
    base.width = sheet.width; base.height = sheet.height;
    base.getContext("2d", { willReadFrequently: true }).drawImage(sheet.picture, 0, 0, sheet.width, sheet.height);
  }
  return base;
}

const hexRgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
/** Tinge mantendo a luz e a sombra do desenho: a cor nova ganha o brilho do pixel. */
function tint(data, i, target, baseColor) {
  const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) /
              (0.299 * baseColor[0] + 0.587 * baseColor[1] + 0.114 * baseColor[2]);
  for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, target[k] * lum);
}

/** Onde fica a cabeça em cada quadro, medido da arte: centro e largura, em fração da célula. */
function headSpot(cells, index) {
  const { data } = cells[index];
  let minX = CELL_W, maxX = 0, minY = CELL_H, sumX = 0, count = 0;
  for (let y = 0; y < CELL_H * 0.42; y++) for (let x = 0; x < CELL_W; x++) {
    if (!data[(y * CELL_W + x) * 4 + 3]) continue;
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y;
    if (y < CELL_H * 0.3) { sumX += x; count++; }
  }
  return { cx: count ? sumX / count : CELL_W / 2, top: minY, width: maxX - minX };
}

/** Chapéu desenhado por cima do sprite, no mesmo traço de desenho animado. */
function drawHat(c, hat, who, dir, cx, top, headW) {
  const side = dir === 1, back = dir === 2;
  const w = headW * (side ? 0.92 : 1.02), y = top + headW * 0.34;
  c.save();
  c.translate(cx, y);
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = "rgba(96,58,38,.65)"; c.lineWidth = 3;
  const fill = color => { c.fillStyle = color; c.fill(); c.stroke(); };
  const ellipse = (x, yy, rx, ry) => { c.beginPath(); c.ellipse(x, yy, rx, ry, 0, 0, Math.PI * 2); };
  if (hat === "strawhat" || hat === "partyhat") {
    ellipse(0, 0, w * 0.68, w * 0.16); fill("#f2d38a");
    c.beginPath(); c.ellipse(0, -2, w * 0.46, w * 0.36, 0, Math.PI, 0); c.closePath(); fill("#f7e0a3");
    c.fillStyle = who === "woman" ? "#ef5b8a" : "#8a5a33";
    c.fillRect(-w * 0.46, -w * 0.1, w * 0.92, w * 0.11);
    if (hat === "partyhat") {
      const colors = ["#e23b2e", "#2e9e4f", "#2e6fd8", "#ffc61a", "#ef5b8a"];
      colors.forEach((color, i) => {
        const fx = -w * 0.62 + i * w * 0.27;
        c.fillStyle = color; c.beginPath();
        c.moveTo(fx, w * 0.1); c.lineTo(fx + w * 0.2, w * 0.1); c.lineTo(fx + w * 0.1, w * 0.3); c.closePath(); c.fill();
      });
    }
  } else if (hat === "cap") {
    const color = who === "woman" ? "#ef7fae" : "#e23b2e";
    c.beginPath(); c.ellipse(0, 0, w * 0.52, w * 0.42, 0, Math.PI, 0); c.closePath(); fill(color);
    // A aba vai para onde o perfil do atlas olha: a esquerda.
    if (!back) { ellipse(side ? -w * 0.55 : 0, side ? 0 : w * 0.13, side ? w * 0.34 : w * 0.52, w * 0.13); fill(color); }
    if (!back && !side) { ellipse(0, -w * 0.16, w * 0.13, w * 0.13); fill("#ffffff"); }
  } else if (hat === "beanie") {
    const color = who === "woman" ? "#9a6fd8" : "#2e6fd8";
    c.beginPath(); c.ellipse(0, 2, w * 0.54, w * 0.44, 0, Math.PI, 0); c.closePath(); fill(color);
    c.save(); c.beginPath(); c.ellipse(0, 2, w * 0.54, w * 0.44, 0, Math.PI, 0); c.clip();
    c.fillStyle = "#ffffff"; c.fillRect(-w * 0.56, -w * 0.24, w * 1.12, w * 0.13); c.restore();
    c.beginPath(); c.roundRect(-w * 0.56, -w * 0.02, w * 1.12, w * 0.17, w * 0.08); fill("#ffffff");
    ellipse(0, -w * 0.46, w * 0.15, w * 0.15); fill("#ffffff");
  } else if (hat === "cowboyhat") {
    const color = who === "woman" ? "#f3e6c8" : "#8a5a33";
    c.beginPath();
    c.moveTo(-w * 0.76, -w * 0.06); c.quadraticCurveTo(0, w * 0.3, w * 0.76, -w * 0.06);
    c.quadraticCurveTo(w * 0.4, -w * 0.22, 0, -w * 0.16); c.quadraticCurveTo(-w * 0.4, -w * 0.22, -w * 0.76, -w * 0.06);
    c.closePath(); fill(color);
    c.beginPath(); c.ellipse(0, 0, w * 0.44, w * 0.4, 0, Math.PI, 0); c.closePath(); fill(color);
    c.fillStyle = who === "woman" ? "#e23b2e" : "#5f3d22";
    c.fillRect(-w * 0.44, -w * 0.1, w * 0.88, w * 0.12);
  }
  c.restore();
}

/** Cópia do atlas com o visual vestido: roupa, botas, pele e chapéu. Guardada em cache. */
function variant(character, look) {
  const wear = { ...DEFAULT_LOOK, ...(look || {}) };
  if (lastVariant && lastVariant.character === character && lastVariant.skin === wear.skin &&
      lastVariant.hat === wear.hat && lastVariant.outfit === wear.outfit && lastVariant.boots === wear.boots)
    return lastVariant.canvas;
  const key = `${character}|${wear.skin}|${wear.hat}|${wear.outfit}|${wear.boots}`;
  let canvas = variants.get(key);
  if (!canvas) {
    const atlas = baseCanvas();
    if (!atlas) return null;
    if (variants.size > 8) variants.clear();
    canvas = document.createElement("canvas");
    canvas.width = atlas.width; canvas.height = atlas.height;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.drawImage(atlas, 0, 0);
    const who = character === "woman" ? "woman" : "man";
    const [shirtHex, pantsHex] = (OUTFITS[wear.outfit] || OUTFITS.overalls)[who];
    const shirt = hexRgb(shirtHex), pants = hexRgb(pantsHex), boots = hexRgb(BOOTS[wear.boots] || BOOTS.leatherboots);
    // Pele: "pêssego" é a cor da arte; as outras são razão sobre ela.
    const skinTarget = hexRgb(CONFIG.skins[wear.skin]?.color || CONFIG.skins.peach.color);
    const skinBase = hexRgb(CONFIG.skins.peach.color);
    const skinFactor = skinTarget.map((v, k) => Math.sqrt(v / skinBase[k]));
    const first = who === "woman" ? PER_CHARACTER : 0;
    const cells = [];
    for (let n = 0; n < PER_CHARACTER; n++) {
      const index = first + n;
      const sx = (index % COLS) * CELL_W, sy = Math.floor(index / COLS) * CELL_H;
      const image = c.getImageData(sx, sy, CELL_W, CELL_H), data = image.data;
      cells.push(image);
      for (let y = 0; y < CELL_H; y++) for (let x = 0; x < CELL_W; x++) {
        const i = (y * CELL_W + x) * 4;
        if (!data[i + 3]) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const isShirt = y > CELL_H * 0.4 && (who === "man" ? (r > 150 && g < 115 && b < 115 && r - g > 70)
                                      : (r > 200 && g > 80 && g < 175 && b > g + 15));
        const isPants = b > 85 && b > r + 25 && g > r;
        const isBoots = y > CELL_H * 0.87 && y < CELL_H * 0.985 && r > 80 && r < 205 && g > 40 && g < 135 && b < 90 && r > g + 20;
        const isSkin = r > 185 && g > 115 && g < 215 && b > 70 && b < 195 && r - b > 35 && g - b > 15 && r > g + 18;
        if (isShirt) tint(data, i, shirt, BASE.shirt[who]);
        else if (isPants) tint(data, i, pants, BASE.pants);
        else if (isBoots) tint(data, i, boots, BASE.boots);
        else if (isSkin) for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, data[i + k] * skinFactor[k]);
      }
      c.putImageData(image, sx, sy);
    }
    if (wear.hat !== "nohat") for (let n = 0; n < PER_CHARACTER; n++) {
      const index = first + n, dir = n < 3 ? n : Math.floor((n - 3) / 4);
      const spot = headSpot(cells, n);
      drawHat(c, wear.hat, who, dir,
        (index % COLS) * CELL_W + spot.cx, Math.floor(index / COLS) * CELL_H + spot.top, spot.width * 0.8);
    }
    variants.set(key, canvas);
  }
  lastVariant = { character, ...wear, canvas };
  return canvas;
}

/**
 * Desenha o personagem com os pés em (x, y) e a altura pedida.
 * heading: 0 de frente, ±π/2 de lado, π de costas. pose como a de sempre.
 * Por quadro: um drawImage do atlas tingido em cache, e só.
 */
export function drawAvatarSprite(c, x, y, height, { character = "man", look, heading = 0, pose = { move: "idle" }, time = 0 } = {}) {
  const canvas = variant(character, look);
  if (!canvas) return false;
  const dir = ((Math.round(heading / (Math.PI / 2)) % 4) + 4) % 4; // 0 frente, 1 direita, 2 costas, 3 esquerda
  const row = dir === 2 ? 2 : dir === 0 ? 0 : 1;
  const walk = pose.move === "walk";
  // A passada acompanha a distância andada (pose.phase, em espaços), não o relógio:
  // andando depressa ou devagar, o pé pousa onde o corpo está, sem patinar.
  // Sem phase (retratos e chamadas antigas), vale o ritmo de sempre.
  const phase = pose.phase ?? time / 540 * 1.5;
  const step = walk ? Math.floor(phase / 0.375) % 4 : 0;
  const index = (character === "woman" ? PER_CHARACTER : 0) + (walk ? 3 + row * 4 + step : row);
  const t = time / 1000;
  let squash = 1, tilt = 0, lift = 0;
  // Sobe e desce aos poucos a cada dois quadros da passada, sem o pulinho seco de antes.
  if (walk) lift = (0.5 - 0.5 * Math.cos(phase / 0.75 * Math.PI * 2)) * height * 0.012;
  else if (pose.move === "crouch") {
    // Desce, trabalha agachado e sobe no fim, sem voltar de estalo ao terminar.
    const p = Math.min(1, Math.max(0, pose.progress ?? 0.7));
    const down = Math.min(1, p * 4, (1 - p) * 4), amount = down * down * (3 - 2 * down);
    squash = 1 - amount * 0.2; tilt = row === 1 ? -amount * 0.14 : 0;
  }
  else if (pose.move === "wave") { const p = pose.progress ?? 0; lift = Math.abs(Math.sin(p * Math.PI * 4)) * height * 0.03; tilt = Math.sin(p * Math.PI * 6) * 0.05; }
  // Inclina para o lado que está olhando (a vara, o bicho): com o perfil
  // espelhado para a direita, o mesmo sinal serve para os dois lados.
  else if (pose.pet || pose.rod !== undefined) tilt = row === 1 ? -0.07 : 0;
  else squash = 1 + Math.sin(t * 2.2) * 0.008;   // respiração, sem custo
  const width = height * CELL_W / CELL_H;
  c.save();
  c.translate(x, y - lift);
  // O perfil do atlas (quadros 1 e 16, homem e mulher) olha para a esquerda:
  // para a direita é ele espelhado. Espelhar a esquerda punha o personagem
  // de costas para onde ele olha — na pesca, de costas para a água.
  if (dir === 1) c.scale(-1, 1);
  if (tilt) c.rotate(tilt);
  if (squash !== 1) c.scale(1, squash);
  c.drawImage(canvas, (index % COLS) * CELL_W, Math.floor(index / COLS) * CELL_H, CELL_W, CELL_H,
    -width / 2, -height, width, height);
  c.restore();
  return true;
}

/** Retrato para o provador da Loja e a escolha de personagem. */
export function avatarPortrait(character, look, heading = 0, size = 420) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  drawAvatarSprite(c, size / 2, size * 0.97, size * 0.92, { character, look, heading, pose: { move: "idle" }, time: 600 });
  return canvas;
}

/** Imagem do personagem com o visual de sempre, para os botões de escolha. */
export function avatarDataURL(character) {
  const key = `portrait:${character}`;
  if (!portraits.has(key)) {
    if (!sheet.ready) return "";
    portraits.set(key, avatarPortrait(character, DEFAULT_LOOK, 0, 300).toDataURL());
  }
  return portraits.get(key);
}

/** Só a cabeça sem chapéu, para o cartão "Sem chapéu" da Loja. */
export function avatarHeadDataURL(character) {
  const key = `head:${character}`;
  if (!portraits.has(key)) {
    if (!sheet.ready) return "";
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 240;
    const c = canvas.getContext("2d");
    drawAvatarSprite(c, 120, 430, 420, { character, look: { ...DEFAULT_LOOK, hat: "nohat" }, heading: 0, pose: { move: "idle" }, time: 600 });
    portraits.set(key, canvas.toDataURL());
  }
  return portraits.get(key);
}
