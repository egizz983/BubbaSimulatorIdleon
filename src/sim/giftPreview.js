import { createBubba } from "./bubba.js";
import { buy, pat, patsLeft } from "./actions.js";
import { seededRandom } from "./runner.js";

const num = (v) => Number(v) || 0;
const OPEN_GIFT = 10;
const HUSTLE = 1;
const JOY = 3;

function copyOf(m) {
  const c = createBubba(
    m.bubba.map((a) => (Array.isArray(a) ? a.slice() : a)),
    m.ext,
    seededRandom(20251218),
  );
  c.hourRefilled = m.hourRefilled;
  return c;
}

export function giftPreview(m, counts = [1, 5, 10]) {
  const emulsify = m.stuff("MegafleshOwned", 5) === 1 && m.stuff("T_FeatureUnlocked", 1) === 1;
  const rows = [];
  let pats = 0;
  for (const want of counts) {
    const c = copyOf(m);
    const B = c.bubba;
    if (emulsify) B[0][15] = JOY;
    pats = 0;
    while (patsLeft(c) > 0 && pat(c)) pats++;
    if (emulsify) B[0][15] = HUSTLE;
    const made = num(B[0][4]);
    const held = num(B[0][0]);
    let opened = 0;
    let cost = 0;
    for (; opened < want; opened++) {
      const price = c.stuff("UpgCost", OPEN_GIFT);
      if (!(num(B[0][0]) >= price)) break;
      cost += price;
      if (!buy(c, OPEN_GIFT)) break;
    }
    rows.push({ want, opened, meat: num(B[0][4]) - made, cost, net: num(B[0][0]) - held });
  }
  return { pats, emulsify, rows };
}
