// Balãozinho da historinha: quem fala, o que pede e quanto já foi feito.
// Fica no cantinho da fazenda, sem tapar os canteiros; some ao tocar em "Entendi"
// e volta quando o capítulo muda ou o objetivo fecha. Regras em systems/story.js.
import { currentStory, storyDone } from "../systems/story.js";

const OBJECTIVE = {
  plant: goal => `Plante ${goal} sementes`, harvest: (goal, key) => key === "corn" ? `Colha ${goal} milhos` : `Colha ${goal} plantas`,
  order: goal => `Entregue ${goal} ${goal === 1 ? "pedido" : "pedidos"}`, fish: goal => `Pesque ${goal} peixes`,
  collect: (goal, key) => key === "egg" ? `Recolha ${goal} ovos` : `Recolha ${goal} produtos`,
  shoo: () => "Espante um bicho", friend: () => "Ajude um vizinho", sell: goal => `Venda ${goal} moedas no Armazém`
};

export function createStoryBalloon({ onTake }) {
  const box = document.createElement("aside");
  box.className = "story-balloon";
  box.hidden = true;
  box.setAttribute("aria-live", "polite");
  document.body.appendChild(box);
  let dismissed = null, lastId = null; // capítulo dispensado: "cap:N" ou "evento:id"

  function update(state, { free = true } = {}) {
    const mission = currentStory(state);
    if (!mission || !free) { box.hidden = true; return; }
    const id = mission.event ? `evento:${mission.event}` : `cap:${mission.step}`;
    lastId = id;
    const done = storyDone(mission);
    if (dismissed === id && !done) { box.hidden = true; return; }
    const html = `
      <span class="story-face" aria-hidden="true">${mission.face}</span>
      <div class="story-body">
        <b>${mission.who}${mission.event ? " · festa" : ` · capítulo ${mission.step + 1}`}</b>
        <p>${mission.text}</p>
        <small>${OBJECTIVE[mission.kind](mission.goal, mission.key)} · ${mission.count}/${mission.goal} · prêmio ${mission.coins} 🪙</small>
      </div>
      ${done
        ? `<button type="button" class="primary" data-story="take">Receber</button>`
        : `<button type="button" data-story="ok" aria-label="Entendi">Entendi</button>`}`;
    if (box.shownHtml !== html) { box.shownHtml = html; box.innerHTML = html; }
    box.hidden = false;
  }
  box.addEventListener("click", event => {
    const action = event.target.closest("[data-story]")?.dataset.story;
    if (action === "take") { dismissed = null; onTake(); }
    if (action === "ok") { dismissed = lastId; box.hidden = true; }
  });
  return { update };
}
