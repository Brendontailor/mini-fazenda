// Os vizinhos do bairro: fazendinhas próprias para visitar, ajudar e ganhar
// presente, no clima de recadinho e depoimento. A visita usa a mesma tela dos
// amigos (src/ui/visitView.js); aqui ficam quem são, a fazenda de cada um e o
// que já foi feito hoje (state.neighbors, sem quebrar save antigo).
import { today } from "./clock.js";

export const NEIGHBORS = [
  {
    id: "rosa", name: "Dona Rosa", farm: "Sítio das Rosas", face: "👵", level: 9,
    note: "Deixei os canteiros prontinhos pra você colher, vizinho! 🌹",
    luck: "Sorte de hoje: quem planta com carinho, colhe com alegria.",
    crops: ["strawberry", "tomato", "sunflower", "carrot"], animals: ["cow", "duck"], coop: 4,
    gift: { coins: 60, seeds: { strawberry: 2 }, text: "Mudas de morango do meu canteiro!" }
  },
  {
    id: "nelson", name: "Seu Nélson", farm: "Rancho do Nélson", face: "👴", level: 12,
    note: "Passa aqui ajudar com os corvos, que eu pago um café. ☕",
    luck: "Sorte de hoje: boi velho conhece o caminho da sombra.",
    crops: ["corn", "wheat", "pumpkin", "corn"], animals: ["cow", "calf", "sheep"], coop: 6,
    gift: { coins: 80, seeds: { corn: 4 }, text: "Milho bom, do meu paiol!" }
  },
  {
    id: "bia", name: "Bia", farm: "Fazendinha da Bia", face: "👧", level: 6,
    note: "Vem ver meus patinhos! E colhe umas cenouras pra mim? 🥕",
    luck: "Sorte de hoje: um peixe grande mora no lago de quem espera.",
    crops: ["carrot", "wheat", "tomato", "carrot"], animals: ["duck", "duck", "goat"], coop: 3,
    gift: { coins: 45, seeds: { carrot: 3 }, text: "Cenourinhas doces, prometo!" }
  }
];
const byId = id => NEIGHBORS.find(neighbor => neighbor.id === id);

export function prepareNeighbors(state) {
  const { day, helped, gifted } = state.neighbors || {};
  const clean = value => Object.fromEntries(Object.entries(value || {}).filter(([id]) => byId(id)).map(([id]) => [id, true]));
  state.neighbors = { day: Number.isSafeInteger(day) ? day : 0, helped: clean(helped), gifted: clean(gifted) };
  rollDay(state);
}
function rollDay(state) {
  const { day } = today();
  if (state.neighbors.day !== day) state.neighbors = { day, helped: {}, gifted: {} };
}
export const helpedToday = (state, id) => { rollDay(state); return !!state.neighbors.helped[id]; };
export const giftedToday = (state, id) => { rollDay(state); return !!state.neighbors.gifted[id]; };
export function markHelped(state, id) { rollDay(state); state.neighbors.helped[id] = true; }
/** Presente do vizinho, uma vez por dia. Devolve o presente ou null. */
export function takeNeighborGift(state, id) {
  const neighbor = byId(id);
  if (!neighbor || giftedToday(state, id)) return null;
  state.neighbors.gifted[id] = true;
  state.coins += neighbor.gift.coins;
  for (const [seed, amount] of Object.entries(neighbor.gift.seeds)) state.seeds[seed] = (state.seeds[seed] || 0) + amount;
  return neighbor.gift;
}
/**
 * A fazendinha do vizinho, no formato que a visita já entende (prepareVisit).
 * Canteiros prontos para colher para ele, bichos e galinheiro com galinhas.
 */
export function neighborFarm(neighbor) {
  const now = Date.now(), plots = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const crop = neighbor.crops[(row * 4 + col) % neighbor.crops.length];
    plots.push({ id: `${neighbor.id}-${col}-${row}`, col: 2 + col, row: 1 + row, crop, plantedAt: now - 24 * 3600 * 1000 });
  }
  return {
    level: neighbor.level, landExpansions: 0, plots, fences: [],
    animals: neighbor.animals.map((type, i) => ({ type, col: 7 + (i % 2), row: 2 + Math.floor(i / 2) * 2, ...(type === "calf" ? { growsAt: now + 24 * 3600 * 1000 } : {}) })),
    items: [{ type: "coop", col: 7, row: 5, hens: neighbor.coop, since: now }],
    dog: null, cat: null, dairyCooler: null, bridge: false
  };
}
