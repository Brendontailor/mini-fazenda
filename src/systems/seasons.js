// Estações do ano e festas, pela data de verdade (hemisfério sul, como no Brasil).
// O cenário muda em src/game/seasonFx.js; as missões da época, em src/systems/story.js.
//
// Para conferir fora de época, sem cheat visível: ?estacao=inverno e/ou ?evento=natal
// (primavera, verao, outono, inverno; junina, natal, pascoa, nenhum). A escolha do
// menu Mais fica guardada neste aparelho; "Automática" volta para a data real.
const KEY = "mini-fazenda-estacao-v1";
export const SEASONS = {
  primavera: { name: "Primavera", emoji: "🌸", text: "Flores por todo lado" },
  verao: { name: "Verão", emoji: "☀️", text: "Sol forte e céu limpo" },
  outono: { name: "Outono", emoji: "🍂", text: "Folhas douradas caindo" },
  inverno: { name: "Inverno", emoji: "❄️", text: "Neve branquinha no campo" }
};
export const EVENTS = {
  junina: { name: "Festa Junina", emoji: "🎪", text: "Bandeirinhas e quadrilha" },
  natal: { name: "Natal", emoji: "🎄", text: "Luzinhas e presente" },
  pascoa: { name: "Páscoa", emoji: "🐰", text: "Ovos escondidos no gramado" }
};
const params = () => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } };

/** Estação da data: primavera 22/9, verão 22/12, outono 20/3, inverno 21/6. */
export function seasonForDate(date = new Date()) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  if (day >= 922 && day < 1222) return "primavera";
  if (day >= 1222 || day < 320) return "verao";
  if (day < 621) return "outono";
  return "inverno";
}
/** Domingo de Páscoa (computus), para a festa cair na data certa todo ano. */
export function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = (h + l - 7 * m + 114) % 31 + 1;
  return new Date(year, month - 1, day);
}
/** Festa da data: junina em junho, Natal de 1 a 26/12, Páscoa na semana dela. */
export function eventForDate(date = new Date()) {
  const month = date.getMonth() + 1, day = date.getDate();
  if (month === 6) return "junina";
  if (month === 12 && day <= 26) return "natal";
  const easter = easterSunday(date.getFullYear()), start = new Date(easter); start.setDate(start.getDate() - 7);
  const at = new Date(date.getFullYear(), date.getMonth(), day);
  if (at >= start && at <= easter) return "pascoa";
  return null;
}
export function seasonChoice() {
  try { const value = localStorage.getItem(KEY); return value && SEASONS[value] ? value : "auto"; } catch { return "auto"; }
}
export function setSeasonChoice(value) {
  try { value === "auto" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, value); } catch { /* fica só nesta visita */ }
}
export function currentSeason(date = new Date()) {
  const forced = params().get("estacao");
  if (forced && SEASONS[forced]) return forced;
  const choice = seasonChoice();
  return choice === "auto" ? seasonForDate(date) : choice;
}
export function currentEvent(date = new Date()) {
  const forced = params().get("evento");
  if (forced === "nenhum") return null;
  if (forced && EVENTS[forced]) return forced;
  return eventForDate(date);
}
