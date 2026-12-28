// O clima das estações e os enfeites das festas, desenhados por cima da fazenda.
// Tudo em espaço de tela e com peças pré-calculadas: por quadro são só elipses e
// triângulos, sem gradiente novo nem alocação — o arrasto continua leve.
// As datas e a escolha ficam em src/systems/seasons.js.
import { currentEvent, currentSeason } from "../systems/seasons.js";

const TINT = {
  primavera: "rgba(255,183,213,.10)", verao: "rgba(255,214,90,.10)",
  outono: "rgba(232,150,50,.16)", inverno: "rgba(210,232,255,.30)"
};
const PARTICLE = {
  primavera: ["#ffb7d5", "#fff0f6", "#ffd94d"], verao: ["#fff3a6", "#ffe27a"],
  outono: ["#e89632", "#c96a1e", "#f2c14e"], inverno: ["#ffffff", "#eaf4ff"]
};
const FLAGS = ["#e23b2e", "#ffc61a", "#2e9e4f", "#2e6fd8", "#ef5b8a", "#f28c28"];
/** Pontinhos fixos (posição, tamanho, velocidade, balanço), sorteados uma vez. */
const DOTS = Array.from({ length: 72 }, (_, i) => {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453, m = Math.sin(i * 269.5 + 183.3) * 28001.8384;
  return { x: n - Math.floor(n), y: m - Math.floor(m), size: 1.6 + (i % 5) * 0.55, fall: 0.014 + (i % 7) * 0.004, sway: 8 + (i % 6) * 3, phase: i * 1.7 };
});
let cached = null, cachedAt = 0;
/** Estação e festa de agora; relê a data a cada meio minuto (a virada do dia entra sozinha). */
function now() {
  const at = Date.now();
  if (!cached || at - cachedAt > 30000) { cached = { season: currentSeason(), event: currentEvent() }; cachedAt = at; }
  return cached;
}
export function forgetSeason() { cached = null; }

/**
 * Desenha por cima da fazenda pronta. `light`: arrastando a câmera ou em aparelho
 * lento, fica só a cor da estação e os enfeites parados — nada caindo.
 */
export function drawSeasonFx(c, width, height, { light = false, still = false, top = 0 } = {}) {
  const { season, event } = now(), time = performance.now() / 1000;
  c.save();
  c.fillStyle = TINT[season];
  c.fillRect(0, 0, width, height);
  if (season === "inverno") { // neve acumulada embaixo, sem esconder os canteiros
    c.fillStyle = "rgba(255,255,255,.20)";
    c.beginPath(); c.ellipse(width / 2, height + height * 0.06, width * 0.72, height * 0.14, 0, 0, Math.PI * 2); c.fill();
  }
  if (season === "verao" && !light) { // brilho do sol forte, respirando devagar
    const glow = 0.05 + 0.02 * Math.sin(time * 0.7);
    c.fillStyle = `rgba(255,226,122,${glow})`;
    c.beginPath(); c.arc(width * 0.86, top + 54, 90, 0, Math.PI * 2); c.fill();
  }
  if (!light && !still) {
    const colors = PARTICLE[season], count = season === "verao" ? 22 : 52;
    for (let i = 0; i < count; i++) {
      const dot = DOTS[i];
      const y = ((dot.y + time * dot.fall) % 1) * (height + 30) - 15;
      const x = dot.x * width + Math.sin(time * 0.9 + dot.phase) * dot.sway;
      c.fillStyle = colors[i % colors.length];
      c.globalAlpha = season === "inverno" ? 0.95 : 0.8;
      c.beginPath();
      if (season === "outono") c.ellipse(x, y, dot.size * 1.5, dot.size * 0.8, time + dot.phase, 0, Math.PI * 2);
      else c.arc(x, y, dot.size, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  if (event === "junina") bunting(c, width, top, time, still);
  if (event === "natal") lights(c, width, top, time, still);
  if (event === "pascoa") eggs(c, width, height);
  c.restore();
}
/** Bandeirinhas de festa junina em dois fios, balançando de leve. */
function bunting(c, width, top, time, still) {
  for (const [drop, sag] of [[6, 34], [40, 26]]) {
    c.strokeStyle = "rgba(90,58,12,.65)"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-6, top + drop);
    c.quadraticCurveTo(width / 2, top + drop + sag * 2, width + 6, top + drop); c.stroke();
    const count = Math.max(8, Math.floor(width / 42));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, x = t * width;
      const y = top + drop + 2 * sag * t * (1 - t) * 2 - sag * 0.0;
      const sway = still ? 0 : Math.sin(time * 2 + i) * 2;
      c.fillStyle = FLAGS[i % FLAGS.length];
      c.beginPath();
      c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.lineTo(x + sway, y + 20); c.closePath(); c.fill();
    }
  }
}
/** Luzinhas de Natal piscando no fio, e neve já vem da estação quando é inverno. */
function lights(c, width, top, time, still) {
  c.strokeStyle = "rgba(40,70,40,.8)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-6, top + 4);
  c.quadraticCurveTo(width / 2, top + 64, width + 6, top + 4); c.stroke();
  const count = Math.max(10, Math.floor(width / 36));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count, x = t * width, y = top + 4 + 120 * t * (1 - t);
    const on = still || Math.sin(time * 3 + i * 1.9) > -0.25;
    c.fillStyle = FLAGS[i % FLAGS.length];
    c.globalAlpha = on ? 1 : 0.35;
    c.beginPath(); c.arc(x, y + 7, 5, 0, Math.PI * 2); c.fill();
    if (on) { c.globalAlpha = 0.25; c.beginPath(); c.arc(x, y + 7, 11, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
  }
}
/** Ovos coloridos escondidos nos cantos do gramado. */
function eggs(c, width, height) {
  const spots = [[0.06, 0.9], [0.16, 0.95], [0.88, 0.92], [0.95, 0.85], [0.5, 0.97]];
  spots.forEach(([fx, fy], i) => {
    const x = fx * width, y = fy * height;
    c.fillStyle = FLAGS[(i + 2) % FLAGS.length];
    c.beginPath(); c.ellipse(x, y, 11, 14, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x - 9, y - 2);
    for (let s = 0; s < 4; s++) c.lineTo(x - 9 + (s + 0.5) * 4.5, y - 6), c.lineTo(x - 9 + (s + 1) * 4.5, y - 2);
    c.stroke();
  });
}
