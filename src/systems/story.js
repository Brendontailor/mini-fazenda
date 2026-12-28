// Missões com história: uma historinha em capítulos, contada em balãozinho por
// quem mora na vizinhança (src/ui/storyBalloon.js). Uma de cada vez, texto curto,
// objetivo que a fazenda já sabe fazer. Nas festas (junina, Natal, Páscoa) a
// missão da época passa na frente, uma por festa e por ano.
//
// Fica em state.story: { step, count, told, event: { id, year, count, done } }.
// Save antigo sem o campo começa do capítulo 1, sem perder nada.
import { currentEvent } from "./seasons.js";
import { addXp } from "./economy.js";

/** who: quem fala no balão. kind/key: o que conta (o mesmo `did` das missões do dia). */
export const STORY = [
  { who: "Dona Rosa", face: "👵", text: "Oi, vizinho! Plante umas sementinhas pra gente ver essa terra sorrir.", kind: "plant", goal: 4, coins: 40, xp: 10 },
  { who: "Dona Rosa", face: "👵", text: "Agora colha o que nasceu. Colheita boa é colheita na hora certa!", kind: "harvest", goal: 4, coins: 50, xp: 12 },
  { who: "Seu Nélson", face: "👴", text: "Ouvi dizer que você vende bem. Entregue um pedido pra vizinhança.", kind: "order", goal: 1, coins: 60, xp: 14 },
  { who: "Bia", face: "👧", text: "O lago tá cheio de peixe! Pesque dois pra eu ver de pertinho.", kind: "fish", goal: 2, coins: 70, xp: 16 },
  { who: "Seu Nélson", face: "👴", text: "Bicho bem cuidado rende mais. Recolha o que seus animais fizeram.", kind: "collect", goal: 3, coins: 80, xp: 18 },
  { who: "Dona Rosa", face: "👵", text: "Sua fazenda tá ficando famosa! Plante uma fileira caprichada.", kind: "plant", goal: 12, coins: 100, xp: 22 },
  { who: "Bia", face: "👧", text: "Os corvos tão de olho no milho... Espante um bicho pra mim?", kind: "shoo", goal: 1, coins: 90, xp: 20 },
  { who: "Seu Nélson", face: "👴", text: "Colha bastante, que a feira de sábado promete.", kind: "harvest", goal: 16, coins: 140, xp: 30 },
  { who: "Dona Rosa", face: "👵", text: "Entregue três pedidos e o bairro todo vai conhecer seu nome.", kind: "order", goal: 3, coins: 160, xp: 34 },
  { who: "Bia", face: "👧", text: "Visite um vizinho e ajude por lá. Amizade também se planta!", kind: "friend", goal: 1, coins: 120, xp: 28 },
  { who: "Seu Nélson", face: "👴", text: "Venda no Armazém até juntar um bom dinheirinho.", kind: "sell", goal: 300, coins: 180, xp: 40 },
  { who: "Dona Rosa", face: "👵", text: "Último capítulo: colha como gente grande, pra festa da colheita!", kind: "harvest", goal: 30, coins: 300, xp: 60 }
];
export const EVENT_STORY = {
  junina: { who: "Dona Rosa", face: "👵", text: "É festa junina! Colha milho pra pamonha da quadrilha.", kind: "harvest", key: "corn", goal: 6, coins: 200, xp: 40 },
  natal: { who: "Seu Nélson", face: "👴", text: "Natal chegando! Entregue pedidos e espalhe alegria.", kind: "order", goal: 3, coins: 250, xp: 50 },
  pascoa: { who: "Bia", face: "👧", text: "O coelhinho passou por aqui! Recolha ovos pra caça aos ovos.", kind: "collect", key: "egg", goal: 4, coins: 200, xp: 40 }
};
const whole = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function prepareStory(state) {
  const { step, count, told, event } = state.story || {};
  state.story = {
    step: Math.min(whole(step), STORY.length), count: whole(count), told: whole(told),
    event: event && EVENT_STORY[event.id]
      ? { id: event.id, year: whole(event.year), count: whole(event.count), done: event.done === true }
      : null
  };
}
/** A missão da festa de agora, se ainda não foi feita neste ano. */
function eventMission(state) {
  const id = currentEvent();
  if (!id) return null;
  const year = new Date().getFullYear(), saved = state.story.event;
  if (saved?.id === id && saved.year === year && saved.done) return null;
  if (!saved || saved.id !== id || saved.year !== year) state.story.event = { id, year, count: 0, done: false };
  return { ...EVENT_STORY[id], event: id, count: state.story.event.count };
}
/** A missão da historinha que vale agora (a da festa passa na frente), ou null no fim. */
export function currentStory(state) {
  const festa = eventMission(state);
  if (festa) return festa;
  const mission = STORY[state.story.step];
  return mission ? { ...mission, step: state.story.step, count: state.story.count } : null;
}
export const storyDone = mission => mission && mission.count >= mission.goal;
/** Conta o que a pessoa fez, igual às missões do dia. */
export function countStory(state, kind, key, amount = 1) {
  const mission = currentStory(state);
  if (!mission || mission.kind !== kind || (mission.key && mission.key !== key)) return;
  if (mission.event) state.story.event.count = Math.min(mission.goal, state.story.event.count + amount);
  else state.story.count = Math.min(mission.goal, state.story.count + amount);
}
/** Recebe o prêmio e avança a historinha. Devolve { coins, xp, mission } ou null. */
export function takeStory(state) {
  const mission = currentStory(state);
  if (!storyDone(mission)) return null;
  if (mission.event) state.story.event.done = true;
  else { state.story.step++; state.story.count = 0; }
  state.coins += mission.coins;
  addXp(state, mission.xp);
  return { coins: mission.coins, xp: mission.xp, mission };
}
