import { parseBubba } from "../sim/state.js";
import { OUTSIDE } from "../data/tables.js";

const num = (v) => Number(v) || 0;

function value(save, key) {
  const v = save[key];
  if (typeof v === "string" && /^[[{]/.test(v.trim())) {
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }
  return v;
}

export function unwrap(json) {
  if (json && typeof json === "object") {
    if (json.Bubba !== undefined) return json;
    if (json.data && typeof json.data === "object" && json.data.Bubba !== undefined) return json.data;
  }
  throw new Error("no Bubba key, so this is not an Idleon save export");
}

export function outsideFromSave(save) {
  const ext = {};
  const why = {};
  const need = (k, fn, ...keys) => {
    const missing = keys.filter((key) => save[key] === undefined);
    if (missing.length) {
      ext[k] = null;
      why[k] = "not in your save";
      return;
    }
    try {
      ext[k] = fn();
    } catch (e) {
      ext[k] = null;
      why[k] = "could not be read from your save";
    }
  };

  const O = () => value(save, "OptLacc");
  const R = () => value(save, "Research");
  const M = () => value(save, "Menagerie");
  const U = () => value(save, "UpgVault");
  const H = () => value(save, "Holes");
  const Su = () => value(save, "Sushi");

  need("fishPow", () => num(O()[267]), "OptLacc");

  need("eventShop58", () => {
    const letter = OUTSIDE.eventShopLetter58.value;
    if (letter == null) throw new Error("missing game data");
    return String(O()[311]).includes(letter) ? 1 : 0;
  }, "OptLacc");

  need("petArenaCruc10", () => {
    let cruc = 0;
    if (num(M()[2][8]) >= 1) {
      const reqs = OUTSIDE.arenaCrucReqs.value;
      for (let r = 0; r < 16 && num(O()[628]) >= reqs[r]; r++) cruc = r + 1;
    }
    return cruc > 10 ? 1 : 0;
  }, "OptLacc", "Menagerie");

  need("sushiRoG39", () => {
    const tiers = Su()[5];
    let unique = 0;
    for (let n = 0; n < 64 && num(tiers[n]) >= 0 && tiers[n] !== undefined; n++) unique = n + 1;
    return unique > 39 ? OUTSIDE.sushiRoG39.value : 0;
  }, "Sushi");

  need("jellyRoG58", () => (num(R()[7][9]) > 58 ? OUTSIDE.jellyRoG58.value : 0), "Research");

  need("oreMunch4_2", () => num(R()[20]?.[22]) * OUTSIDE.oreMunch4_2.value, "Research");

  need("vault65", () => {
    const v89 = num(U()[89]) * OUTSIDE.vault89.value;
    return num(U()[65]) * OUTSIDE.vault65.value * (1 + v89 / 100);
  }, "UpgVault");

  need("fountain2_18", () => {
    const m = num(H()[32][2][18]);
    const marble = 0 == m ? 1 : 1.5 + 0.5 * m;
    return Math.round(marble * num(H()[31][2][18]) * OUTSIDE.fountain2_18.value);
  }, "Holes");

  need("minehead5", () => (num(R()[7][4]) > 5 ? OUTSIDE.minehead5.value : 0), "Research");

  ext.menagerieAoE = 1;

  need("menagerieBoost20", () => OUTSIDE.menagerieBoost20.value * num(M()[3][20]), "Menagerie");

  const kla = Object.keys(save).filter((k) => /^KLA_\d+$/.test(k));
  if (kla.length) {
    ext.killsLeft50 = Math.min(...kla.map((k) => num(value(save, k)?.[50]?.[0])));
  } else {
    ext.killsLeft50 = null;
    why.killsLeft50 = "save has no KLA_n";
  }

  ext.companion51 = null;
  why.companion51 = "not in the save: pick one of the Companion 51 buttons";

  return { ext, why };
}

export function companionValue(choice) {
  const c = OUTSIDE.companion51.value;
  return choice === "levelled" ? c.levelled : choice === "owned" ? c.owned : 0;
}

export function timeFromSave(save) {
  const ta = value(save, "TimeAway");
  const savedAt = Number(ta?.GlobalTime);
  const lastCatchUp = Number(ta?.Sailing);
  if (!(savedAt > 0) || !(lastCatchUp > 0)) {
    return { savedAt: null, lastCatchUp: null, why: "save has no TimeAway.GlobalTime and TimeAway.Sailing" };
  }
  return { savedAt, lastCatchUp };
}

export function loadSave(json) {
  const save = unwrap(json);
  const bubba = parseBubba(save.Bubba);
  const { ext, why } = outsideFromSave(save);
  const time = timeFromSave(save);
  return { bubba, ext, why, time };
}
