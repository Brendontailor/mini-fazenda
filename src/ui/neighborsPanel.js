// Vizinhos no menu Mais: cartãozinho de cada um, com recado, sorte do dia,
// botão de visitar e presente do dia. Regras em src/systems/neighbors.js.
import { NEIGHBORS, giftedToday, helpedToday } from "../systems/neighbors.js";

export function createNeighborsPanel({ onVisit, onGift }) {
  const body = document.querySelector("#neighborsBody");
  if (!body) return { update() {} };
  let shown = "";
  function update(state) {
    const html = NEIGHBORS.map(neighbor => `
      <article class="neighbor-card">
        <span class="neighbor-face" aria-hidden="true">${neighbor.face}</span>
        <div class="neighbor-body">
          <b>${neighbor.farm}</b>
          <small>${neighbor.name} · <i class="ic ic-estrela" aria-hidden="true"></i> nível ${neighbor.level}${helpedToday(state, neighbor.id) ? " · ✓ ajudado hoje" : ""}</small>
          <p class="neighbor-note">“${neighbor.note}”</p>
          <small class="neighbor-luck">${neighbor.luck}</small>
          <div class="neighbor-actions">
            <button type="button" class="primary" data-neighbor-visit="${neighbor.id}"><i class="ic2 ic2-vizinhos" aria-hidden="true"></i> Visitar</button>
            <button type="button" data-neighbor-gift="${neighbor.id}" ${giftedToday(state, neighbor.id) ? "disabled" : ""}>
              ${giftedToday(state, neighbor.id) ? `<i class="ic ic-presente" aria-hidden="true"></i> Presente recebido` : `<i class="ic ic-presente" aria-hidden="true"></i> Receber presente`}</button>
          </div>
        </div>
      </article>`).join("");
    if (html !== shown) { shown = html; body.innerHTML = html; }
  }
  body.addEventListener("click", event => {
    const visit = event.target.closest("[data-neighbor-visit]")?.dataset.neighborVisit;
    const gift = event.target.closest("[data-neighbor-gift]")?.dataset.neighborGift;
    const neighbor = NEIGHBORS.find(entry => entry.id === (visit || gift));
    if (!neighbor) return;
    if (visit) onVisit(neighbor);
    else onGift(neighbor);
  });
  return { update };
}
