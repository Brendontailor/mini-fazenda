// Galinheiro: as galinhas são compradas uma a uma, e quanto mais galinhas, mais ovos.
import { CONFIG } from "../config.js";

const LEGACY_HENS = 2; // galinheiros de antes das galinhas: a mesma produção de ovos que tinham

export const isCoop = item => item?.type === "coop";
export const hensIn = item => item.hens || 0;
export const isScared = (item, now = Date.now()) => !!item.scare && now < item.scare.until;

/** Segundos para cada ovo, ou Infinity sem galinhas. */
export const eggSeconds = item => hensIn(item) ? CONFIG.items.coop.makes.seconds / hensIn(item) : Infinity;

/** Tempo de produção acumulado, em ms. Com as galinhas assustadas, ele fica parado. */
export function layingTime(item, now = Date.now()) {
  const paused = item.scare ? Math.max(0, Math.min(now, item.scare.until) - item.scare.at) : 0;
  return Math.max(0, now - item.since - paused);
}

/** Recomeça a contagem com `time` ms já acumulados e, se for o caso, o susto pela frente. */
export function setLayingTime(item, time, now = Date.now()) {
  item.since = now - Math.ceil(time);
  if (item.scare) item.scare = isScared(item, now) ? { at: now, until: item.scare.until } : undefined;
  if (!item.scare) delete item.scare;
}

/** Muda o número de galinhas sem perder os ovos prontos nem o que já andou do próximo. */
function changeHens(item, hens, now = Date.now()) {
  const eggs = hensIn(item) ? layingTime(item, now) / (eggSeconds(item) * 1000) : 0;
  item.hens = hens;
  setLayingTime(item, Math.min(eggs, CONFIG.items.coop.makes.max) * eggSeconds(item) * 1000 || 0, now);
}

export const freePerches = item => CONFIG.items.coop.hens - hensIn(item);

/** Põe até `amount` galinhas no galinheiro. Devolve quantas couberam. */
export function addHens(item, amount) {
  const added = Math.min(amount, freePerches(item));
  if (added > 0) changeHens(item, hensIn(item) + added);
  return added;
}

export function scareHens(item, seconds, now = Date.now()) {
  setLayingTime(item, layingTime(item, now), now);
  item.scare = { at: now, until: now + seconds * 1000 };
}

/** O lobo leva uma, mas nunca a última. */
export function loseHen(item) {
  if (hensIn(item) < 2) return false;
  changeHens(item, hensIn(item) - 1);
  return true;
}

/**
 * Galinha chocando: com 3 ou mais galinhas e lugar livre, uma choca por 12 horas
 * e nascem 3 pintinhos; em 2 dias eles viram galinhas (até encher o galinheiro;
 * os que não couberem viram moedas de venda). Campos no item: hatchAt, chicks,
 * chicksGrowAt, chicksRest. Save antigo não tem nenhum: começa sem chocar.
 */
export const CHICKS = { hens: 3, hatch: 12 * 3600, growth: 2 * 24 * 3600, size: 3, rest: 24 * 3600, sell: 25 };
export function followChicks(state, now = Date.now()) {
  const news = [];
  for (const coop of state.items.filter(isCoop)) {
    if (coop.chicks > 0 && coop.chicksGrowAt <= now) {
      const grown = Math.min(coop.chicks, freePerches(coop)), sold = coop.chicks - grown;
      if (grown) addHens(coop, grown);
      if (sold) state.coins += sold * CHICKS.sell;
      delete coop.chicks; delete coop.chicksGrowAt;
      coop.chicksRest = now + CHICKS.rest * 1000;
      news.push({ kind: "grown", grown, sold });
    } else if (coop.hatchAt && coop.hatchAt <= now) {
      delete coop.hatchAt;
      coop.chicks = CHICKS.size;
      coop.chicksGrowAt = coop.chicksGrowAt || now + CHICKS.growth * 1000;
      news.push({ kind: "hatched", size: CHICKS.size });
    } else if (!coop.hatchAt && !coop.chicks && hensIn(coop) >= CHICKS.hens && freePerches(coop) > 0 && !(coop.chicksRest > now)) {
      coop.hatchAt = now + CHICKS.hatch * 1000;
      news.push({ kind: "laid" });
    }
  }
  return news;
}

/** Quem já tinha galinheiro ganha as galinhas que mantêm a produção; os guardados também. */
export function prepareCoops(state) {
  if (!Number.isFinite(state.spareHens)) state.spareHens = LEGACY_HENS * (state.itemStock.coop || 0);
  // Quem já usava o galinheiro antes de existirem níveis também pode comprar galinhas.
  if (state.unlocked?.includes("items.coop") && !state.unlocked.includes("animals.hen")) state.unlocked.push("animals.hen");
  for (const item of state.items.filter(isCoop)) {
    if (!Number.isFinite(item.hens)) item.hens = LEGACY_HENS;
    for (const key of ["hatchAt", "chicksGrowAt", "chicksRest"]) if (key in item && !Number.isFinite(item[key])) delete item[key];
    if (!(item.chicks > 0)) { delete item.chicks; delete item.chicksGrowAt; }
    if (item.scare && !Number.isFinite(item.scare.until)) delete item.scare;
  }
}
