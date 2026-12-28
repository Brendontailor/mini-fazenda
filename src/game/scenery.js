// Cenário da fazenda: céu, morros, campo, terreno e árvores. O lago fica em src/game/lake.js.
//
// Tudo é desenhado em "unidades de cenário": a origem (0,0) é a ponta de trás
// do terreno e uma célula mede 76×38. Assim a composição é a mesma em qualquer
// tela, e a câmera só precisa mover e ampliar o conjunto.

import { inLake, LAKE_SPOT } from "./lake.js";
import { toScene } from "../systems/wildlife.js";

const TAU = Math.PI * 2;

/** Altura da linha do horizonte acima da ponta de trás do terreno. */
export const HORIZON = 120;

// Números pseudoaleatórios fixos: o campo nasce igual em todos os aparelhos.
function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ellipse(c, x, y, rx, ry, color, angle = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TAU);
  c.fill();
}

function groundShadow(c, x, y, rx, ry, strength = 0.3) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const shadow = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  shadow.addColorStop(0, `rgba(31,62,30,${strength})`);
  shadow.addColorStop(0.6, `rgba(31,62,30,${strength * 0.55})`);
  shadow.addColorStop(1, "rgba(31,62,30,0)");
  c.fillStyle = shadow;
  c.beginPath();
  c.arc(0, 0, rx, 0, TAU);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- Céu

// Do alto ao horizonte. A camada da noite (src/game/sky.js) ainda escurece estas cores.
const SKY_STOPS = [0, 0.5, 0.82, 1];
const SKY_COLORS = {
  day: [[30, 144, 233], [74, 186, 246], [158, 226, 250], [255, 244, 203]],
  dusk: [[112, 140, 205], [214, 172, 196], [255, 190, 140], [255, 214, 130]],
  night: [[42, 58, 104], [66, 92, 140], [108, 134, 172], [150, 166, 190]],
  rain: [[134, 154, 172], [164, 182, 196], [190, 204, 212], [208, 217, 218]]
};
const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

// Gradientes e peças do céu ficam prontos: refazer a cada quadro pesava no
// arrasto da câmera. A chave arredonda noite/chuva, o visual não muda.
const skyGradients = new Map();
const skySprites = new Map();
function skySprite(key, width, height, paint) {
  let sprite = skySprites.get(key);
  if (!sprite) {
    if (skySprites.size > 12) skySprites.clear();
    sprite = document.createElement("canvas");
    sprite.width = width; sprite.height = height;
    paint(sprite.getContext("2d"));
    skySprites.set(key, sprite);
  }
  return sprite;
}

/** night e rain: de 0 a 1. */
export function drawSky(c, view, night = 0, rain = 0) {
  const key = `${Math.round(night * 20)}:${Math.round(rain * 20)}`;
  let sky = skyGradients.get(key);
  if (!sky) {
    if (skyGradients.size > 24) skyGradients.clear();
    const { day, dusk, night: dark, rain: grey } = SKY_COLORS;
    sky = c.createLinearGradient(0, -HORIZON - 330, 0, -HORIZON + 10);
    SKY_STOPS.forEach((stop, i) => {
      const clear = night < 0.5 ? mix(day[i], dusk[i], night * 2) : mix(dusk[i], dark[i], night * 2 - 1);
      sky.addColorStop(stop, `rgb(${mix(clear, grey[i], rain * (1 - night * 0.7)).map(Math.round).join()})`);
    });
    skyGradients.set(key, sky);
  }
  c.fillStyle = sky;
  c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}

export function drawSun(c, x, y) {
  const sprite = skySprite("sun", 480, 480, g => { g.translate(240, 240); g.scale(2, 2); paintSun(g, 0, 0); });
  c.drawImage(sprite, x - 120, y - 120, 240, 240);
}
function paintSun(c, x, y) {
  const glow = c.createRadialGradient(x, y, 8, x, y, 120);
  glow.addColorStop(0, "rgba(255,240,170,.98)");
  glow.addColorStop(0.2, "rgba(255,232,150,.62)");
  glow.addColorStop(0.55, "rgba(255,236,170,.22)");
  glow.addColorStop(1, "rgba(255,240,190,0)");
  ellipse(c, x, y, 120, 120, glow);
  const disk = c.createRadialGradient(x - 5, y - 6, 2, x, y, 22);
  disk.addColorStop(0, "#fffbe8");
  disk.addColorStop(0.55, "#ffe873");
  disk.addColorStop(1, "#ffc93c");
  ellipse(c, x, y, 21, 21, disk);
}

/** Lua e estrelas, em um céu transparente. */
export function drawNightSky(c, view) {
  const cell = 46;
  for (let row = Math.floor(view.top / cell); row * cell < -HORIZON - 40; row++) {
    for (let col = Math.floor(view.left / cell); col * cell < view.right; col++) {
      const random = seeded(col * 73856093 ^ row * 19349663), bright = random();
      const x = (col + random()) * cell, y = (row + random()) * cell;
      ellipse(c, x, y, 0.5 + bright * 0.75, 0.5 + bright * 0.75, `rgba(255,250,226,${(0.4 + bright * 0.6).toFixed(2)})`);
      if (bright > 0.88) {
        c.fillStyle = "rgba(255,250,226,.55)";
        c.fillRect(x - 3.4, y - 0.2, 6.8, 0.4);
        c.fillRect(x - 0.2, y - 3.4, 0.4, 6.8);
      }
    }
  }

  const x = 62, y = -HORIZON - 104;
  const glow = c.createRadialGradient(x, y, 12, x, y, 90);
  glow.addColorStop(0, "rgba(226,236,255,.42)");
  glow.addColorStop(0.4, "rgba(206,222,255,.13)");
  glow.addColorStop(1, "rgba(200,218,255,0)");
  ellipse(c, x, y, 90, 90, glow);
  const disk = c.createRadialGradient(x - 6, y - 6, 2, x, y, 20);
  disk.addColorStop(0, "#fffef4");
  disk.addColorStop(0.75, "#f4eed6");
  disk.addColorStop(1, "#d9d5c6");
  ellipse(c, x, y, 18, 18, disk);
  for (const [dx, dy, r] of [[-6, -3, 4], [5, 4, 4.8], [4, -8, 2.4], [-5, 8, 2.6], [11, -2, 1.8]]) ellipse(c, x + dx, y + dy, r, r * 0.92, "rgba(170,168,166,.34)");
}

/** rain: de 0, branca, a 1, carregada. A nuvem fica pronta em imagem, por tom de chuva. */
export function drawCloud(c, x, y, size = 1, rain = 0) {
  const bucket = Math.round(rain * 4) / 4;
  const sprite = skySprite(`cloud${bucket}`, 320, 160, g => { g.translate(160, 96); g.scale(2, 2); paintCloud(g, bucket); });
  c.drawImage(sprite, x - 80 * size, y - 48 * size, 160 * size, 80 * size);
}
function paintCloud(c, rain) {
  const tone = (light, dark) => `rgb(${mix(light, dark, rain).map(Math.round).join()})`;
  const puffs = () => {
    c.beginPath();
    c.roundRect(-50, -13, 104, 20, 10);
    for (const [dx, dy, r] of [[-28, -13, 16], [-5, -24, 22], [22, -16, 17]]) {
      c.moveTo(dx + r, dy);
      c.arc(dx, dy, r, 0, TAU);
    }
    c.fill();
  };
  const body = c.createLinearGradient(0, -46, 0, 8);
  body.addColorStop(0, tone([255, 255, 255], [206, 214, 222]));
  body.addColorStop(0.6, tone([251, 254, 255], [176, 187, 199]));
  body.addColorStop(1, tone([211, 233, 244], [134, 148, 164]));
  c.fillStyle = body;
  puffs();
  // Sombra macia na barriga e um fio de luz no topo.
  c.save();
  c.fillStyle = tone([196, 222, 238], [110, 126, 144]);
  c.globalAlpha = 0.55;
  c.beginPath(); c.ellipse(2, 6, 48, 9, 0, 0, TAU); c.fill();
  c.globalAlpha = 0.8;
  c.fillStyle = tone([255, 255, 255], [226, 233, 240]);
  c.beginPath(); c.ellipse(-8, -38, 20, 6, -0.25, 0, TAU); c.fill();
  c.restore();
}

// ---------------------------------------------------------------- Morros

function ridge(c, view, color, height) {
  const step = 14;
  const start = Math.floor(view.left / step) * step;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(start, -HORIZON + 40);
  for (let x = start; x <= view.right + step; x += step) c.lineTo(x, -HORIZON - height(x));
  c.lineTo(view.right + step, -HORIZON + 40);
  c.closePath();
  c.fill();
}

const farHills = x => 52 + 17 * Math.sin(x / 118 + 0.6) + 9 * Math.sin(x / 47 + 2);
const middleHills = x => 27 + 13 * Math.sin(x / 142 + 3.6) + 5 * Math.sin(x / 61);
const nearHills = x => 9 + 8 * Math.sin(x / 173 + 1.1) + 3 * Math.sin(x / 71 + 2);

function verticalGradient(c, top, bottom, ...colors) {
  const gradient = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

/** Percorre só os itens repetidos que aparecem na tela. */
function repeat(view, spacing, margin, draw) {
  const first = Math.floor((view.left - margin) / spacing);
  const last = Math.ceil((view.right + margin) / spacing);
  for (let i = first; i <= last; i++) draw(i * spacing, seeded(i * 7919 + spacing * 31));
}

function drawHills(c, view) {
  ridge(c, view, verticalGradient(c, -HORIZON - 80, -HORIZON, "#4b93a8", "#79b8a4"), farHills);
  // Mata distante na encosta do fundo, em azul-esverdeado.
  repeat(view, 19, 16, (x, random) => {
    if (random() < 0.35) return;
    const px = x + random() * 14, py = -HORIZON - farHills(px) + 4 + random() * 7;
    const r = 4 + random() * 3;
    ellipse(c, px, py - r * 0.5, r, r * 0.9, "#3f7f8c");
    ellipse(c, px + r * 0.9, py - r * 0.3, r * 0.7, r * 0.65, "#35707e");
  });
  ridge(c, view, verticalGradient(c, -HORIZON - 46, -HORIZON + 10, "#5cab5e", "#93d173"), middleHills);

  // Bosques distantes acompanhando a encosta do meio.
  repeat(view, 23, 20, (x, random) => {
    if (random() < 0.42) return;
    const px = x + random() * 16, py = -HORIZON - middleHills(px) + 3 + random() * 8;
    const r = 4.5 + random() * 3.5;
    ellipse(c, px, py - r * 0.6, r, r, "#4f9a5f");
    ellipse(c, px + r, py - r * 0.35, r * 0.75, r * 0.75, "#439254");
    ellipse(c, px - r * 0.25, py - r * 0.95, r * 0.5, r * 0.45, "rgba(205,242,150,.55)");
  });

  ridge(c, view, verticalGradient(c, -HORIZON - 20, -HORIZON + 30, "#8fd45c", "#7cc74e"), nearHills);
  // Fio de luz acompanhando a crista do morro mais perto.
  c.strokeStyle = "rgba(232,250,180,.65)";
  c.lineWidth = 2;
  c.beginPath();
  for (let x = Math.floor(view.left / 14) * 14; x <= view.right + 14; x += 14) {
    const y = -HORIZON - nearHills(x);
    x === Math.floor(view.left / 14) * 14 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
}

// ---------------------------------------------------------------- Campo

const FLOWER_COLORS = ["#fff8e6", "#ffd23e", "#ff7d9c", "#b388f0", "#ff8a5c"];

function drawFlower(c, x, y, size, color) {
  c.strokeStyle = "#5c9a45";
  c.lineWidth = 0.9 * size;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 5 * size);
  c.stroke();
  c.fillStyle = color;
  c.beginPath();
  for (let petal = 0; petal < 5; petal++) {
    const a = petal * TAU / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * 1.9 * size, py = y - 6 * size + Math.sin(a) * 1.6 * size;
    c.moveTo(px + 1.5 * size, py);
    c.arc(px, py, 1.5 * size, 0, TAU);
  }
  c.fill();
  ellipse(c, x, y - 6 * size, 1.15 * size, 1.05 * size, color === "#ffd95e" ? "#c98432" : "#f2b53c");
}

function drawTuft(c, x, y, size, color) {
  c.strokeStyle = color;
  c.lineWidth = 1.3 * size;
  c.beginPath();
  for (const [dx, dy] of [[-4, -5], [-0.5, -7.5], [3.6, -5.5]]) {
    c.moveTo(x + dx * 0.25, y);
    c.quadraticCurveTo(x + dx * 0.3, y + dy * 0.6, x + dx * size, y + dy * size);
  }
  c.stroke();
}

function drawMeadow(c, view) {
  c.fillStyle = verticalGradient(c, -HORIZON + 8, 420, "#93d654", "#7fc94a", "#63b53e");
  c.fillRect(view.left, -HORIZON + 14, view.right - view.left, Math.max(0, view.bottom + HORIZON));

  const cell = 92;
  const firstRow = Math.max(0, Math.floor((view.top + HORIZON) / cell) - 1);
  const lastRow = Math.ceil((view.bottom + HORIZON) / cell);
  const cells = draw => {
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = Math.floor(view.left / cell) - 1; col <= Math.ceil(view.right / cell); col++) {
        draw(col * cell, -HORIZON + 26 + row * cell, seeded(col * 73856093 ^ row * 19349663));
      }
    }
  };

  // Manchas largas de luz e sombra quebram o verde chapado.
  cells((x, y, random) => {
    const px = x + random() * cell, py = y + 14 + random() * cell;
    const rx = 58 + random() * 50, light = random() > 0.45;
    c.save();
    c.translate(px, py);
    c.scale(1, 0.34);
    const patch = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    patch.addColorStop(0, light ? "rgba(232,250,155,.5)" : "rgba(44,116,44,.3)");
    patch.addColorStop(1, light ? "rgba(214,239,134,0)" : "rgba(63,131,58,0)");
    ellipse(c, 0, 0, rx, rx, patch);
    c.restore();
  });

  c.lineCap = "round";
  cells((x, y, random) => {
    for (let i = 0; i < 4; i++) {
      drawTuft(c, x + random() * cell, y + random() * cell, 0.65 + random() * 0.45,
        random() > 0.5 ? "rgba(52,130,46,.65)" : "rgba(216,244,135,.85)");
    }
    if (random() > 0.78) {
      // Pedrinhas claras espalhadas pelo campo.
      const px = x + random() * cell, py = y + random() * cell;
      ellipse(c, px, py, 3.4, 2, "rgba(120,128,110,.5)");
      ellipse(c, px - 0.8, py - 0.8, 2.2, 1.3, "#cfd4c2");
      ellipse(c, px + 5, py + 2.4, 2, 1.2, "#b9c0ab");
    }
    if (random() > 0.28) {
      // Flores nascem em pequenos grupos da mesma cor.
      const color = FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)];
      const px = x + random() * cell, py = y + random() * cell;
      for (let i = 0; i < 7; i++) {
        drawFlower(c, px + (random() - 0.5) * 36, py + (random() - 0.5) * 18, 0.7 + random() * 0.35, color);
      }
    }
  });
}

// ---------------------------------------------------------------- Terreno

/** Pontas do losango do terreno: trás, direita, frente e esquerda. */
function landCorners(cols, rows) {
  const at = (col, row) => [(col - row) * 38, (col + row) * 19];
  return [at(0, 0), at(cols, 0), at(cols, rows), at(0, rows)];
}

/** Grama aparada: faixas claras, capim miúdo nas células e tufos na borda. */
function drawLandGrass(c, cols, rows) {
  const at = (col, row) => [(col - row) * 38, (col + row) * 19];
  // Uma faixa sim, outra não, no sentido das colunas.
  c.beginPath();
  for (let row = 0; row < rows; row += 2) {
    [at(0, row), at(cols, row), at(cols, row + 1), at(0, row + 1)].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
  }
  c.fillStyle = "rgba(224,248,150,.26)";
  c.fill();

  // Todo o capim de uma cor sai em um traço só, para a câmera andar leve em fazendas grandes.
  const blades = [[], []], edge = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const random = seeded(col * 73856093 ^ row * 19349663 ^ 5);
      for (let i = 0; i < 3; i++) blades[i % 2].push([...at(col + random(), row + random()), 0.4 + random() * 0.25]);
    }
  }
  const border = (count, place) => {
    for (let i = 0; i < count * 5; i++) {
      const random = seeded(i * 83492791 ^ count * 7 ^ Math.round(place(0)[0]));
      const [x, y] = place((i + random()) / 5);
      edge.push([x + (random() - 0.5) * 7, y + (random() - 0.5) * 5, 0.55 + random() * 0.45]);
    }
  };
  border(cols, t => at(t, 0));
  border(cols, t => at(t, rows));
  border(rows, t => at(0, t));
  border(rows, t => at(cols, t));
  for (const [list, color] of [[blades[0], "rgba(84,156,62,.38)"], [blades[1], "rgba(226,248,160,.6)"], [edge, "rgba(84,150,60,.55)"]]) {
    c.strokeStyle = color;
    c.lineWidth = 1;
    c.beginPath();
    for (const [x, y, size] of list) {
      for (const [dx, dy] of [[-4, -5], [-0.5, -7.5], [3.6, -5.5]]) {
        c.moveTo(x + dx * 0.25, y);
        c.lineTo(x + dx * size, y + dy * size);
      }
    }
    c.stroke();
  }
}

function drawLand(c, cols, rows) {
  const corners = landCorners(cols, rows), front = corners[2];

  // Caminho de terra que chega pela frente da fazenda.
  const lane = () => {
    c.beginPath();
    c.moveTo(front[0], front[1] - 6);
    c.bezierCurveTo(front[0] + 6, front[1] + 60, front[0] - 70, front[1] + 90, front[0] - 60, front[1] + 170);
    c.bezierCurveTo(front[0] - 50, front[1] + 260, front[0] + 60, front[1] + 320, front[0] + 40, front[1] + 1400);
    c.stroke();
  };
  c.lineCap = "round";
  c.strokeStyle = "rgba(62,118,42,.45)";
  c.lineWidth = 44;
  lane();
  c.strokeStyle = "#dcb87e";
  c.lineWidth = 37;
  lane();
  c.strokeStyle = "#ecd3a0";
  c.lineWidth = 20;
  lane();
  // Pedrinhas encaixadas no caminho, como na prévia: fileiras ao longo da curva,
  // cada pedra com sombra embaixo e luz em cima. Tudo na paisagem pronta, custo zero por quadro.
  const laneCurve = (p0, p1, p2, p3) => t => {
    const u = 1 - t;
    return [u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
            u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]];
  };
  const lanePoint = laneCurve([front[0], front[1] - 6], [front[0] + 6, front[1] + 60], [front[0] - 70, front[1] + 90], [front[0] - 60, front[1] + 170]);
  const laneOn = laneCurve([front[0] - 60, front[1] + 170], [front[0] - 50, front[1] + 260], [front[0] + 60, front[1] + 320], [front[0] + 40, front[1] + 1400]);
  const stone = (x, y, rx, tone) => {
    ellipse(c, x, y + rx * 0.32, rx, rx * 0.58, "rgba(150,116,72,.55)");
    ellipse(c, x, y, rx, rx * 0.6, tone);
    ellipse(c, x - rx * 0.3, y - rx * 0.22, rx * 0.45, rx * 0.26, "rgba(255,248,225,.75)");
  };
  const STONES = ["#e8d3a8", "#dcc08e", "#cfb183", "#e2c99c"];
  for (let i = 0; i < 90; i++) {
    const random = seeded(i * 2654435761);
    const [x, y] = i < 55 ? lanePoint(random()) : laneOn(random() * 0.45);
    stone(x + (random() - 0.5) * 26, y + (random() - 0.5) * 7, 3 + random() * 3.4, STONES[i % STONES.length]);
  }

  // Terreno plano, no nível do campo: a borda some aos poucos no gramado em volta.
  const outline = () => {
    c.beginPath();
    corners.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
  };
  c.lineJoin = "round";
  for (const [width, color] of [[20, "rgba(165,230,110,.24)"], [13, "rgba(165,230,110,.38)"], [6, "rgba(165,230,110,.65)"]]) {
    outline();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  outline();
  const land = c.createLinearGradient(0, corners[0][1], 0, corners[2][1]);
  land.addColorStop(0, "#b2e878");
  land.addColorStop(0.55, "#a2e066");
  land.addColorStop(1, "#8fd457");
  c.fillStyle = land;
  c.fill();
  // Xadrez bem sutil das células, como gramado cortado em duas direções.
  c.save();
  outline();
  c.clip();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if ((col + row) % 2) continue;
      const at = (a, b) => [(a - b) * 38, (a + b) * 19];
      c.beginPath();
      [at(col, row), at(col + 1, row), at(col + 1, row + 1), at(col, row + 1)].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      c.closePath();
      c.fillStyle = "rgba(255,255,215,.11)";
      c.fill();
    }
  }
  c.restore();
  drawLandGrass(c, cols, rows);

  // Flores dos dois lados da entrada.
  drawBush(c, front[0] - 52, front[1] + 22, 0, 0.95);
  drawBush(c, front[0] + 50, front[1] + 22, 2, 0.95);
}

// ---------------------------------------------------------------- Fundo da fazenda
//
// Celeiro, casinha e cercas de madeira atrás do terreno, como na prévia aprovada.
// É só decoração de fundo: não entra no save, não ocupa espaço e não muda o jogo.
// Desenhado por cima das árvores do fundo e dos bichos da mata (lobo, ratinho),
// para nenhum deles passar por cima do telhado: quem está atrás, fica atrás.
// O farm.js guarda esta camada pronta em sprite, então não custa por quadro.

function poly(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
  c.fill();
}

/** Cerca de madeira de (x1, y1) a (x2, y2): duas travessas e postes com chapéu. */
function drawBackdropFence(c, x1, y1, x2, y2) {
  c.lineCap = "round";
  for (const [lift, color, width] of [[-11, "#8a5a30", 4.6], [-19, "#9c6a38", 4.6], [-20.6, "#c08d52", 1.6]]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1, y1 + lift);
    c.lineTo(x2, y2 + lift);
    c.stroke();
  }
  const steps = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 38));
  for (let i = 0; i <= steps; i++) {
    const x = x1 + (x2 - x1) * i / steps, y = y1 + (y2 - y1) * i / steps;
    c.fillStyle = "#7c4f28";
    c.beginPath(); c.roundRect(x - 3, y - 27, 6, 28, 2); c.fill();
    c.fillStyle = "#b98350";
    c.beginPath(); c.roundRect(x - 3, y - 27, 2.4, 28, 1.2); c.fill();
    c.fillStyle = "#d7aa70";
    c.beginPath(); c.roundRect(x - 4, y - 29.5, 8, 4, 2); c.fill();
  }
}

/** Celeiro vermelho fofo, telhado marrom e portas com X branco. Base em (x, y). */
function drawBackdropBarn(c, x, y) {
  c.save();
  c.translate(x, y);
  groundShadow(c, 6, 3, 88, 15, 0.34);
  // Parede do lado, um tom mais escura.
  poly(c, [[38, -76], [74, -60], [74, -6], [38, 0]], "#b02e26");
  c.strokeStyle = "rgba(120,20,16,.45)";
  c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 1; i < 4; i++) { c.moveTo(38 + i * 9, -76 + i * 4); c.lineTo(38 + i * 9, -i * 1.5); }
  c.stroke();
  // Janelinha do lado.
  poly(c, [[52, -48], [64, -43], [64, -30], [52, -35]], "#bfe6f7");
  c.strokeStyle = "#fff6e8"; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(52, -48); c.lineTo(64, -43); c.lineTo(64, -30); c.lineTo(52, -35); c.closePath(); c.stroke();
  // Parede da frente, tábuas verticais.
  const wall = c.createLinearGradient(-62, 0, 38, 0);
  wall.addColorStop(0, "#e0483a"); wall.addColorStop(0.6, "#cf352b"); wall.addColorStop(1, "#bc2c24");
  c.fillStyle = wall;
  c.beginPath(); c.roundRect(-62, -78, 100, 78, 3); c.fill();
  c.strokeStyle = "rgba(130,22,18,.4)";
  c.lineWidth = 1.5;
  c.beginPath();
  for (let px = -50; px < 38; px += 12) { c.moveTo(px, -77); c.lineTo(px, -1); }
  c.stroke();
  c.fillStyle = "rgba(255,214,170,.35)";
  c.fillRect(-62, -78, 7, 78);
  // Telhado marrom com a frente em gambrel, cobrindo frente e lado.
  const roof = c.createLinearGradient(0, -122, 0, -58);
  roof.addColorStop(0, "#8a5a34"); roof.addColorStop(0.55, "#74471f"); roof.addColorStop(1, "#5f3a1c");
  poly(c, [[-72, -74], [-54, -104], [-28, -120], [30, -120], [60, -106], [84, -82], [84, -58], [46, -76]], roof);
  c.save();
  c.beginPath();
  [[-72, -74], [-54, -104], [-28, -120], [30, -120], [60, -106], [84, -82], [84, -58], [46, -76]]
    .forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
  c.closePath();
  c.clip();
  c.strokeStyle = "rgba(46,26,12,.4)";
  c.lineWidth = 2;
  c.beginPath();
  for (let ry = -112; ry < -58; ry += 11) { c.moveTo(-76, ry); c.lineTo(88, ry + 14); }
  c.stroke();
  c.fillStyle = "rgba(255,220,170,.22)";
  poly(c, [[-72, -74], [-54, -104], [-28, -120], [-6, -120], [-30, -100], [-44, -74]], "rgba(255,220,170,.22)");
  c.restore();
  // Beiral branco acompanhando a frente do telhado.
  c.strokeStyle = "#fff6e8";
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(-70, -75); c.lineTo(-53, -103); c.lineTo(-28, -118); c.lineTo(30, -118); c.lineTo(45, -104); c.lineTo(47, -77);
  c.stroke();
  // Mirante no alto.
  c.fillStyle = "#cf352b";
  c.beginPath(); c.roundRect(-16, -134, 22, 15, 2); c.fill();
  poly(c, [[-20, -133], [-5, -146], [10, -133]], "#5f3a1c");
  c.fillStyle = "#fff6e8";
  c.fillRect(-10, -130, 10, 8);
  // Janela do sótão com X.
  c.fillStyle = "#fff6e8";
  c.beginPath(); c.roundRect(-24, -104, 24, 24, 2); c.fill();
  c.fillStyle = "#a83a2c";
  c.fillRect(-21, -101, 18, 18);
  c.strokeStyle = "#fff6e8"; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-21, -101); c.lineTo(-3, -83); c.moveTo(-3, -101); c.lineTo(-21, -83);
  c.stroke();
  // Portas grandes com X branco.
  c.fillStyle = "#fff6e8";
  c.beginPath(); c.roundRect(-36, -50, 48, 50, 2); c.fill();
  c.fillStyle = "#c23327";
  c.fillRect(-32, -46, 19, 46);
  c.fillRect(-11, -46, 19, 46);
  c.strokeStyle = "#fff6e8"; c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(-32, -46); c.lineTo(-13, 0); c.moveTo(-13, -46); c.lineTo(-32, 0);
  c.moveTo(-11, -46); c.lineTo(8, 0); c.moveTo(8, -46); c.lineTo(-11, 0);
  c.stroke();
  // Fardos de feno e um barril encostados.
  for (const [hx, hy, r] of [[-80, -2, 11], [-64, 1, 9]]) {
    ellipse(c, hx, hy - r * 0.6, r, r * 0.82, "#eec25e");
    c.strokeStyle = "#c99a35"; c.lineWidth = 1.8;
    c.beginPath(); c.ellipse(hx, hy - r * 0.6, r * 0.55, r * 0.44, 0, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(hx, hy - r * 0.6, r * 0.24, r * 0.19, 0, 0, TAU); c.stroke();
  }
  c.fillStyle = "#9c6a38";
  c.beginPath(); c.roundRect(78, -20, 15, 20, 4); c.fill();
  c.strokeStyle = "#6e4520"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(78, -14); c.lineTo(93, -14); c.moveTo(78, -6); c.lineTo(93, -6); c.stroke();
  c.restore();
}

/** Casinha de madeira com telhado de telha laranja e floreira. Base em (x, y). */
function drawBackdropCottage(c, x, y) {
  c.save();
  c.translate(x, y);
  groundShadow(c, 4, 3, 76, 14, 0.34);
  // Chaminé de pedra atrás do telhado.
  c.fillStyle = "#b9b3a6";
  c.beginPath(); c.roundRect(34, -108, 15, 34, 2); c.fill();
  c.fillStyle = "#8f887b";
  c.beginPath(); c.roundRect(31, -112, 21, 6, 2); c.fill();
  for (const [dx, dy] of [[38, -100], [44, -92], [37, -84]]) ellipse(c, dx, dy, 3, 2.4, "rgba(120,114,102,.6)");
  // Parede do lado.
  poly(c, [[30, -60], [64, -46], [64, -4], [30, 0]], "#b57a44");
  c.strokeStyle = "rgba(110,66,30,.45)";
  c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 1; i < 5; i++) { c.moveTo(30, -60 + i * 12); c.lineTo(64, -46 + i * 10.5); }
  c.stroke();
  poly(c, [[42, -42], [54, -37], [54, -24], [42, -29]], "#bfe6f7");
  c.strokeStyle = "#fff3d6"; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(42, -42); c.lineTo(54, -37); c.lineTo(54, -24); c.lineTo(42, -29); c.closePath(); c.stroke();
  // Parede da frente, tábuas horizontais quentes.
  const wall = c.createLinearGradient(-58, 0, 30, 0);
  wall.addColorStop(0, "#dda05e"); wall.addColorStop(0.6, "#cb8a4c"); wall.addColorStop(1, "#ba783e");
  c.fillStyle = wall;
  c.beginPath(); c.roundRect(-58, -62, 88, 62, 3); c.fill();
  c.strokeStyle = "rgba(120,72,32,.4)";
  c.lineWidth = 1.5;
  c.beginPath();
  for (let py = -50; py < 0; py += 11) { c.moveTo(-57, py); c.lineTo(29, py); }
  c.stroke();
  c.fillStyle = "rgba(255,226,180,.4)";
  c.fillRect(-58, -62, 7, 62);
  // Telhado: a aba do lado e a frente em triângulo, telha laranja.
  poly(c, [[-14, -102], [36, -88], [74, -44], [30, -60]], "#c85a26");
  const roof = c.createLinearGradient(0, -104, 0, -56);
  roof.addColorStop(0, "#f08a3c"); roof.addColorStop(1, "#dd6c28");
  poly(c, [[-70, -58], [-14, -104], [32, -58]], roof);
  c.save();
  c.beginPath();
  c.moveTo(-70, -58); c.lineTo(-14, -104); c.lineTo(32, -58); c.closePath();
  c.clip();
  c.strokeStyle = "rgba(150,64,20,.45)";
  c.lineWidth = 2;
  c.beginPath();
  for (let ry = -96; ry < -56; ry += 9) {
    for (let rx = -72; rx < 34; rx += 13) { c.moveTo(rx, ry); c.quadraticCurveTo(rx + 6.5, ry + 5, rx + 13, ry); }
  }
  c.stroke();
  c.restore();
  c.strokeStyle = "#fff3d6";
  c.lineWidth = 3.6;
  c.lineJoin = "round";
  c.beginPath(); c.moveTo(-68, -59); c.lineTo(-14, -102); c.lineTo(30, -59); c.stroke();
  // Janelinha redonda no sótão.
  ellipse(c, -14, -76, 8, 8, "#fff3d6");
  ellipse(c, -14, -76, 5.6, 5.6, "#a8dcf2");
  // Janela da frente com floreira.
  c.fillStyle = "#fff3d6";
  c.beginPath(); c.roundRect(-48, -46, 26, 26, 2); c.fill();
  c.fillStyle = "#a8dcf2";
  c.fillRect(-45, -43, 20, 20);
  c.strokeStyle = "#fff3d6"; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-35, -43); c.lineTo(-35, -23); c.moveTo(-45, -33); c.lineTo(-25, -33); c.stroke();
  c.fillStyle = "#8a5a30";
  c.beginPath(); c.roundRect(-50, -21, 30, 7, 2); c.fill();
  for (const [dx, color] of [[-45, "#ff5f7e"], [-38, "#ffd23e"], [-31, "#ff8fab"], [-24, "#ff5f7e"]]) {
    ellipse(c, dx, -23, 4.4, 3.6, "#4f9a44");
    ellipse(c, dx, -25, 3, 3, color);
    ellipse(c, dx, -25, 1.1, 1.1, "#fff3d6");
  }
  // Porta com janelinha redonda.
  c.fillStyle = "#8a5426";
  c.beginPath(); c.roundRect(2, -40, 20, 40, 3); c.fill();
  c.strokeStyle = "rgba(80,44,16,.55)"; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(8.5, -39); c.lineTo(8.5, -1); c.moveTo(15.5, -39); c.lineTo(15.5, -1); c.stroke();
  ellipse(c, 12, -30, 5, 5, "#fff3d6");
  ellipse(c, 12, -30, 3.4, 3.4, "#ffe9a8");
  ellipse(c, 18.5, -18, 1.8, 1.8, "#ffd23e");
  // Varandinha de madeira na frente.
  poly(c, [[-64, 0], [36, 0], [52, 11], [-50, 11]], "#c08d52");
  c.strokeStyle = "rgba(110,66,30,.5)"; c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 1; i < 6; i++) { c.moveTo(-64 + i * 16.6, 0); c.lineTo(-50 + i * 17, 11); }
  c.stroke();
  c.restore();
}

export function drawBackdrop(c) {
  drawBackdropFence(c, 24, -40, 330, 113);
  drawBackdropFence(c, -196, -44, -470, 93);
  drawBackdropFence(c, -580, 196, -438, 267);
  drawBackdropCottage(c, -302, -30);
  drawBackdropBarn(c, -82, -26);
  drawBush(c, -318, -6, 1, 1.05);
  drawBush(c, 16, -16, 2, 0.95);
  drawBush(c, -176, -18, 0, 0.9);
}

/** Tudo o que não se mexe atrás dos objetos: morros, campo e terreno. */
export function drawLandscape(c, view, cols, rows) {
  drawHills(c, view);
  drawMeadow(c, view);
  drawLand(c, cols, rows);
}

// ---------------------------------------------------------------- Vegetação

const LEAVES = [
  { dark: "#2e7d34", mid: "#4da843", light: "#8fd654", shine: "#d2f58c" },
  { dark: "#358232", mid: "#5fb23e", light: "#a5e052", shine: "#e2f795" },
  { dark: "#22703e", mid: "#3c9a4c", light: "#74cc5c", shine: "#bdf08e" }
];
const BUSH_FLOWERS = ["#ffd23e", "#fff8e6", "#ff7d9c"];
const pick = (list, variant) => list[Math.abs(variant) % list.length];

export function drawBush(c, x, y, variant = 0, size = 1) {
  const leaf = pick(LEAVES, variant);
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  groundShadow(c, 0, 1, 18, 5);
  for (const [dx, dy, r] of [[-8, -5, 7], [8, -5, 6.5], [0, -8, 8.5]]) ellipse(c, dx, dy, r, r * 0.9, leaf.dark);
  for (const [dx, dy, r] of [[-8.5, -6.5, 5.6], [7.6, -6.4, 5.2], [-0.6, -10, 6.8]]) ellipse(c, dx, dy, r, r * 0.85, leaf.mid);
  for (const [dx, dy, r] of [[-9.6, -8.4, 3], [6.4, -8.2, 2.8], [-2.2, -12.2, 3.8]]) ellipse(c, dx, dy, r, r * 0.75, leaf.light);
  ellipse(c, -3, -13.5, 4.6, 2.2, "rgba(220,248,170,.55)");
  const flower = pick(BUSH_FLOWERS, variant);
  for (const [dx, dy] of [[-10, -3.5], [-3, -6], [4, -11], [10, -5], [-6, -11], [7, -2]]) {
    ellipse(c, dx, dy, 2.2, 2.1, flower);
    ellipse(c, dx, dy, 0.8, 0.8, "#e09a35");
  }
  c.restore();
}

function drawLeafyTree(c, variant) {
  const leaf = pick(LEAVES, variant);
  groundShadow(c, 5, 1, 38, 10, 0.34);

  const trunk = c.createLinearGradient(-8, 0, 9, 0);
  trunk.addColorStop(0, "#a8713f");
  trunk.addColorStop(0.45, "#8e5a32");
  trunk.addColorStop(1, "#66401f");
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(-11, 2);
  c.quadraticCurveTo(-5, -5, -5, -24);
  c.lineTo(-13, -46);
  c.lineTo(-8, -48);
  c.lineTo(0, -34);
  c.lineTo(9, -48);
  c.lineTo(14, -45);
  c.lineTo(6, -24);
  c.quadraticCurveTo(6, -5, 12, 2);
  c.quadraticCurveTo(0, 5, -11, 2);
  c.fill();

  // Copa em três camadas cheias: sombra embaixo, cor no meio, luz no alto.
  const layer = (color, blobs) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y, r] of blobs) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
    c.fill();
  };
  layer(leaf.dark, [[-25, -56, 17], [25, -55, 17], [0, -50, 18], [-19, -76, 19], [20, -76, 19], [1, -86, 21], [0, -68, 24]]);
  layer(leaf.mid, [[-27, -60, 13], [22, -60, 13.5], [-3, -56, 14], [-20, -79, 16], [16, -80, 16], [-2, -90, 17], [-3, -72, 19]]);
  layer(leaf.light, [[-22, -84, 11], [-6, -94, 13], [9, -86, 10], [-10, -82, 11], [-28, -65, 7.5], [-20, -63, 6], [13, -66, 7.5], [20, -64, 6]]);
  // Pinceladas de sol nas folhas do alto.
  c.strokeStyle = leaf.shine;
  c.lineWidth = 2.6;
  c.lineCap = "round";
  c.beginPath();
  for (const [x, y] of [[-26, -89], [-17, -84], [-13, -100], [-4, -95], [5, -91], [-30, -68], [12, -69]]) {
    c.moveTo(x - 2.5, y + 1);
    c.quadraticCurveTo(x, y - 1.8, x + 3, y);
  }
  c.stroke();
  // Frutinhas coloridas escondidas na copa, variando com a árvore.
  const fruit = ["#ff7d9c", "#ffb02e", "#ff5252"][Math.abs(variant) % 3];
  for (const [x, y] of [[-24, -62], [-8, -74], [14, -64], [24, -80], [-16, -92], [6, -84], [-30, -76], [18, -92]]) {
    ellipse(c, x, y, 2.8, 2.8, fruit);
    ellipse(c, x - 0.8, y - 0.9, 0.9, 0.9, "rgba(255,255,255,.85)");
  }
}

/** Folha arqueada; `serrated` recorta a borda como em um coqueiro. */
function drawFrond(c, { x, y, tipX, tipY, lift, width, color, light, serrated }) {
  const controlX = x + (tipX - x) * 0.5, controlY = Math.min(y, tipY) - lift;
  const point = t => [
    (1 - t) ** 2 * x + 2 * (1 - t) * t * controlX + t * t * tipX,
    (1 - t) ** 2 * y + 2 * (1 - t) * t * controlY + t * t * tipY
  ];
  const steps = 9, over = [], under = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [px, py] = point(t);
    const half = width * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7;
    over.push([px, py - half * 0.45]);
    under.push([px, py + half]);
  }
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  over.forEach(([px, py]) => c.lineTo(px, py));
  c.lineTo(tipX, tipY + width * 0.4);
  for (let i = steps; i > 0; i--) {
    c.lineTo(under[i][0], under[i][1]);
    if (serrated) {
      const [mx, my] = point((i - 0.5) / steps);
      c.lineTo(mx, my + width * 0.25);
    }
  }
  c.closePath();
  c.fill();
  c.strokeStyle = light;
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(controlX, controlY, tipX, tipY);
  c.stroke();
}

function drawPalm(c, variant) {
  const lean = [-9, 8, 13][Math.abs(variant) % 3];
  groundShadow(c, 4, 1, 32, 8, 0.32);

  const trunk = c.createLinearGradient(-7, 0, 9, 0);
  trunk.addColorStop(0, "#d3a262");
  trunk.addColorStop(0.5, "#b27f47");
  trunk.addColorStop(1, "#83572f");
  c.fillStyle = trunk;
  c.beginPath();
  c.moveTo(-9, 2);
  c.bezierCurveTo(-4, -30, lean - 11, -70, lean - 4, -108);
  c.lineTo(lean + 5, -108);
  c.bezierCurveTo(lean - 1, -70, 6, -30, 9, 2);
  c.quadraticCurveTo(0, 5, -9, 2);
  c.fill();
  c.strokeStyle = "rgba(92,58,28,.42)";
  c.lineWidth = 1.5;
  for (let i = 1; i < 10; i++) {
    const t = i / 10, cy = -108 * t;
    const cx = 3 * (1 - t) * t * t * (lean - 6) + t ** 3 * lean;
    c.beginPath();
    c.moveTo(cx - 6 + t * 2, cy);
    c.quadraticCurveTo(cx, cy + 3.5, cx + 6 - t * 2, cy);
    c.stroke();
  }

  const fronds = [
    [-56, -20, 20, 0], [58, -18, 20, 0], [-34, -44, 14, 0], [36, -44, 14, 0],
    [-62, 14, 34, 1], [64, 14, 34, 1], [-34, 32, 38, 2], [36, 32, 38, 2]
  ];
  const tones = [["#22703a", "#43a047"], ["#358c40", "#7ed957"], ["#4cae46", "#b5ec6d"]];
  for (const [dx, dy, lift, tone] of fronds) {
    drawFrond(c, { x: lean, y: -109, tipX: lean + dx, tipY: -109 + dy, lift, width: 11,
      color: tones[tone][0], light: tones[tone][1], serrated: true });
  }
  for (const [dx, dy] of [[-6, -101], [6, -102], [0, -97]]) {
    ellipse(c, lean + dx, dy, 5, 5.4, "#7b4d28");
    ellipse(c, lean + dx - 1.4, dy - 1.6, 1.8, 1.8, "#b98350");
  }
}

function drawBanana(c) {
  groundShadow(c, 3, 1, 34, 8, 0.32);
  const stem = c.createLinearGradient(-9, 0, 9, 0);
  stem.addColorStop(0, "#c5d67a");
  stem.addColorStop(0.5, "#9dbb58");
  stem.addColorStop(1, "#6f9440");
  c.fillStyle = stem;
  c.beginPath();
  c.moveTo(-10, 2);
  c.quadraticCurveTo(-6, -30, -5, -62);
  c.lineTo(5, -62);
  c.quadraticCurveTo(6, -30, 10, 2);
  c.quadraticCurveTo(0, 5, -10, 2);
  c.fill();
  c.strokeStyle = "rgba(86,118,45,.5)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-3, 0);
  c.quadraticCurveTo(-1, -28, -2, -56);
  c.moveTo(4, 0);
  c.quadraticCurveTo(3, -24, 2, -44);
  c.stroke();

  const leaf = (dx, dy, lift, color, light) =>
    drawFrond(c, { x: 0, y: -61, tipX: dx, tipY: -61 + dy, lift, width: 13, color, light });
  leaf(-30, -42, 6, "#3f8f42", "#73b955");
  leaf(32, -40, 6, "#3f8f42", "#73b955");
  leaf(-58, -8, 26, "#4fa147", "#94d060");
  leaf(60, -6, 26, "#4fa147", "#94d060");

  // Cacho pendurado na frente do tronco.
  c.strokeStyle = "#7d9a45";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(2, -60);
  c.quadraticCurveTo(15, -60, 14, -46);
  c.stroke();
  c.lineCap = "round";
  for (let row = 0; row < 3; row++) {
    for (let i = -1; i <= 1; i++) {
      const bx = 14 + i * 4.6, by = -47 + row * 6.5;
      c.strokeStyle = i === 1 ? "#e5b32f" : "#ffd84d";
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(bx + i * 3, by + 3, bx + i * 2.6, by + 7);
      c.stroke();
    }
  }
  ellipse(c, 14, -24, 3, 4.4, "#8d3f5d");

  leaf(-44, 22, 34, "#5fb14b", "#b0e06d");
  leaf(-14, 20, 16, "#6bbb50", "#bce878");
}

export function drawTree(c, x, y, size, variant, type) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  if (type === "palm") drawPalm(c, variant);
  else if (type === "banana") drawBanana(c);
  else drawLeafyTree(c, variant);
  c.restore();
}

// ---------------------------------------------------------------- Mata

/**
 * Mata que continua atrás da fazenda, de um lado ao outro, e arbustos soltos nas
 * laterais. O terreno só cresce para a frente (y > |x| / 2), então nada daqui
 * fica no caminho dele. Chama `place` de trás para a frente.
 */
export function forest(view, place) {
  const items = [];
  // O meio já tem as árvores e o lago da fazenda.
  const outside = x => x < -330 || x > 370;
  const lake = toScene(LAKE_SPOT), onLake = (x, y) => inLake(x - lake.x, y - lake.y, 1.3);
  for (const [y, spacing, size] of [[-97, 56, 0.6], [-66, 74, 0.72], [-30, 92, 0.8]]) {
    repeat(view, spacing, 90, (x, random) => {
      const px = x + (random() - 0.5) * spacing * 0.55, py = y + (random() - 0.5) * 18;
      const kind = random(), variant = Math.floor(random() * 3), gap = random();
      if (!outside(px) || gap < 0.1 || onLake(px, py)) return;
      items.push({ x: px, y: py, size: size * (0.92 + random() * 0.2), variant, type: kind < 0.2 ? "palm" : "tree" });
    });
  }
  repeat(view, 48, 30, (x, random) => {
    const px = x + random() * 30, py = -14 + random() * 18;
    if (outside(px) && !onLake(px, py)) items.push({ x: px, y: py, size: 0.8, variant: Math.floor(random() * 3), type: "bush" });
  });
  for (const row of [70, 150, 240]) {
    repeat(view, 210, 60, (x, random) => {
      const px = x + random() * 140, py = row + random() * 50;
      if (py < Math.abs(px) / 2 - 60 && !onLake(px, py)) items.push({ x: px, y: py, size: 0.9, variant: Math.floor(random() * 3), type: "bush" });
    });
  }
  items.sort((a, b) => a.y - b.y).forEach(place);
}
