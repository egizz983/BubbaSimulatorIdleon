import { BUBBA_UPG, SPELUNKY } from "../data/tables.js";
import { EXTERNAL } from "../sim/bubba.js";
import { patsLeft, patsNow } from "../sim/actions.js";
import { chanceAtLeast } from "../sim/diceOdds.js";
import { amount, big, multi, multiplierInfo, timer, gameText } from "./format.js";

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (v) => Number(v) || 0;
const t = (s) => esc(gameText(timer(s)));
const pct = (v) => `${Math.round(v * 100) / 100}%`;

const row = (k, v, note) =>
  `<tr><th>${esc(k)}</th><td>${v}</td>${note ? `<td class="note">${esc(note)}</td>` : "<td></td>"}</tr>`;
const card = (title, rows, locked, wide) =>
  `<section class="card${locked ? " locked" : ""}${wide ? " wide" : ""}"><h3>${esc(title)}</h3>${
    locked ? `<p class="note">${esc(locked)}</p>` : `<table>${rows.join("")}</table>`
  }</section>`;

const GATE = { 0: 1, 1: 6, 2: 9, 3: 12, 4: 15, 5: 21 };
const lockedBy = (f) => `Locked: buy ${BUBBA_UPG[GATE[f]].name} to unlock`;

function meat(m) {
  const S = m.stuff;
  const B = m.bubba;
  const rate = S("MeatsliceRate");
  const n = S("TotalUpgTypesAvailable");
  const rows = [
    row("Per second", big(rate)),
    row("Per minute", big(60 * rate)),
    row("Per hour", big(3600 * rate)),
    row("Made this run", amount(num(B[0][4]), 1e8), "unlocks upgrade tiles"),
    row("Upgrades unlocked", `${n} / 28`),
  ];
  if (n < 28) {
    const need = S("MeatProdREQ", n) - num(B[0][4]);
    rows.push(row("Next unlock in", amount(Math.max(0, need), 1e8), rate > 0 ? `about ${gameText(timer(need / rate))} of production` : ""));
  }
  rows.push(row("Total upgrade levels", amount(S("TotalQTYofLVs"))));
  rows.push(row("2x level chance", pct(S("DoubleLVchancePCT")), "a free extra level, cost unchanged"));
  return card("Meat", rows);
}

function happiness(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 0)) return card("Happiness", [], lockedBy(0));
  const per = S("DailyPetting");
  const used = num(B[0][5]);
  return card("Happiness", [
    row(
      "Pats left",
      `${patsLeft(m)}`,
      m.hourRefilled ? `${patsNow(m)} this hour, next hour's taken` : `${patsNow(m)} now + ${per} next hour${used < 0 ? ` (${-used} banked)` : ""}`,
    ),
    row("Happiness a pat", amount(S("DailyPet_HappinessQTY"))),
    row("Pats refill in", t(3600 - num(B[0][13]))),
    row("Happiness per upgrade", `${Math.round(100 * S("DailyPet_HappinessFromUpg")) / 100}`, "Buyer Grin"),
    row("Drain while away", `${amount(S("HappinessLoss"))} / s`, "while the game is closed"),
  ]);
}

function charisma(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 1)) return card("Charisma", [], lockedBy(1));
  const rows = [];
  for (let n = 0; n < 6; n++) {
    const b = S("CharismaBonus", n);
    const txt = gameText(SPELUNKY[35][n])
      .replace("{", `${Math.round(b * 100) / 100}`)
      .replace("}", multiplierInfo(1 + b / 100))
      .replace("$", `${Math.floor(1e4 * (1 - 1 / (1 + b / 100))) / 100}`)
      .trim();
    const tags = [B[0][6] == n + 1 ? "levelling" : "", B[0][15] == n + 1 ? "emulsified, 3x" : ""].filter(Boolean).join(", ");
    rows.push(row(gameText(SPELUNKY[36][n]), `Lv ${num(B[3][n])} / 120 · ${esc(txt)}`, tags));
  }
  rows.push(row("Progress", `${amount(num(B[0][8]))} / ${amount(S("CharismaTraitREQ"))}`, "to the next level"));
  rows.push(row("Speed", multi(S("CharismaTraitSPD"))));
  const sel = num(B[0][6]);
  if (sel > 0 && num(B[3][sel - 1]) < 120) {
    const left = Math.max(0, S("CharismaTraitREQ") - num(B[0][8]));
    rows.push(row("Next level in", t(left / S("CharismaTraitSPD")), gameText(SPELUNKY[36][sel - 1])));
  }
  return card("Charisma", rows);
}

function gifts(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 2)) return card("Gifts", [], lockedBy(2));
  const rows = [row("Choices a run", `${S("GiftSelectionOptions")}`)];
  for (let s = 0; s < 2; s++) {
    const g = num(B[0][2 + s]);
    if (g < 1) {
      rows.push(row(`Gift ${s + 1}`, s === 1 && S("MegafleshOwned", 2) !== 1 ? "needs the 3rd Megaflesh" : "none chosen"));
      continue;
    }
    const p = S("GiftPassiveBonus", g - 1, 0);
    const passive = gameText(String(SPELUNKY[40][g - 1]).split("@")[0])
      .replace("{", `${Math.floor(p)}`)
      .replace("}", multiplierInfo(1 + p / 100))
      .trim();
    rows.push(row(`Gift ${s + 1}`, `${esc(gameText(SPELUNKY[39][g - 1]))} · ${esc(passive)}`));
  }
  return card("Gifts", rows);
}

function maxRoll(S) {
  const n = S("Dice_Rolled");
  const sides = S("Dice_MaxSides");
  const best = S("Dice_Multi", Array(n).fill(sides), 99);
  return row("Max roll multi", multi(best), `${n} dice all on ${sides}`);
}

function maxRollOdds(S) {
  const n = S("Dice_Rolled");
  const sides = S("Dice_MaxSides");
  const L = S("Dice_Luck");
  const e = Math.max(0.5, 1.4 - (L / (L + 200)) * 0.9);
  const one = sides > 1 ? 1 - Math.pow((sides - 1) / sides, 1 / e) : 1;
  const all = Math.pow(one, n);
  return row("Max roll odds", all >= 1 ? "every roll" : `1 in ${amount(Math.round(1 / all))}`, `${pct(100 * one)} a die`);
}

function beatOdds(S, rolled) {
  const keeps = S("MegafleshOwned", 4) == 1;
  const label = keeps ? "Next roll replaces it" : "Next roll no worse";
  if (!rolled) return row(label, "100%", "no roll yet");
  const target = Math.round(S("Dice_Multi"));
  const p = chanceAtLeast(S("Dice_Rolled"), S("Dice_MaxSides"), S("Dice_Luck"), target);
  const shown = p >= 0.01 ? pct(100 * p) : p > 0 ? `1 in ${amount(Math.round(1 / p))}` : "never";
  return row(label, shown, keeps ? "worse rolls are thrown away" : "a worse roll replaces it too");
}

function dice(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 3)) return card("Dice", [], lockedBy(3));
  const faces = B[4].filter((f) => num(f) >= 1);
  return card("Dice", [
    row("Faces", faces.join(" · ") || "no roll yet", `sum ${faces.reduce((a, f) => a + num(f), 0)}`),
    row("Meat multi", multi(S("Dice_Multi"))),
    row("Dice rolled", `${S("Dice_Rolled")}`),
    row("Sides", `${S("Dice_MaxSides")}`),
    maxRoll(S),
    maxRollOdds(S),
    beatOdds(S, faces.length > 0),
    row("Luck", amount(S("Dice_Luck")), "low rolls rarer"),
    row("Price resets in", t(3600 - num(B[0][13])), "Dice Roll"),
  ]);
}

const SMOKE_CAP = (7200 * 8.9) / 1.1;

function smokeOdds(T) {
  const e = Math.max(0.1, 9 - (10 * T) / (7200 + T));
  const atLeast = (k) => (k <= 0 ? 1 : k >= 5 ? 0 : 1 - Math.pow(k / 5, 1 / e));
  return [0, 1, 2, 3, 4].map((k) => atLeast(k) - (k === 4 ? 0 : atLeast(k + 1)));
}

function smoker(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 4)) return card("Smoker", [], lockedBy(4));
  const odds = smokeOdds(num(B[0][14]));
  const tiers = [0, 1, 2, 3, 4].map((n) =>
    row(`Tier ${n + 1} meats`, amount(num(B[5][n])), `+${SPELUNKY[34][n]}% each · ${(100 * odds[n]).toFixed(1)}% now`),
  );
  const c2 = S("SmokeMeat_2xChancePCT") / 100;
  const lo = 1 + Math.floor(c2);
  const frac = c2 - Math.floor(c2);
  const per = frac > 0 ? `${lo} or ${lo + 1} meats a cure (${pct(100 * frac)} for ${lo + 1})` : `${lo} meats a cure`;
  return card("Smoker", [
    ...tiers,
    row("Meat multi", multi(S("SmokeMeat_Multi"))),
    row("Smoking for", `${t(Math.min(num(B[0][14]), SMOKE_CAP))} / ${t(SMOKE_CAP)}`, num(B[0][14]) >= SMOKE_CAP ? "capped: waiting longer does nothing" : "longer waits make better meat"),
    row("2x smoke chance", pct(100 * c2), per),
    row("10x smoke chance", pct(S("SmokeMeat_10xChancePCT")), "Slabcakes gift"),
  ]);
}

function coins(m) {
  const S = m.stuff;
  const B = m.bubba;
  if (!S("T_FeatureUnlocked", 5)) return card("Spare coins", [], lockedBy(5));
  const k = 1 + S("MegafleshOwned", 10);
  return card("Spare coins", [
    row("Pennies", amount(num(B[0][9])), "+1% each"),
    row("Nickels", amount(num(B[0][10])), "+5% each"),
    row("Quarters", amount(num(B[0][11])), "+25% each"),
    row("Dollars", amount(num(B[0][12])), "+100% each"),
    row("Meat multi", multi(S("SpareCoins_Multi"))),
    row("Find chance", pct(100 * S("SpareCoins_FindChance")), "per upgrade bought"),
    `<tr><th>Odds</th><td colspan="2">dollar ${pct(100 * 0.001 * k)} · quarter ${pct(100 * 0.02 * k)} · nickel ${pct(100 * 0.25 * k)}</td></tr>`,
  ]);
}

function megaflesh(m) {
  const owned = num(m.bubba[1][8]);
  const rows = [row("Owned", `${owned}`, owned >= 12 ? `Chromatic x${owned - 11}` : "")];
  rows.push(row("Next costs", big(m.stuff("UpgCost", 8)), "resets the run"));
  return card("Megaflesh", rows);
}

const xs = (n) => (n >= 100 ? `x${amount(n)}` : `x${Number(n.toPrecision(3))}`);
const meatX = (v) => xs(1 + v / 100);
const costX = (v) => `${xs(1 / (1 + v / 100))} cost`;
const SHOW = {
  fishPow: (v) => `${amount(v)} POW`,
  eventShop58: (v) => `x${1 + 2 * v} meat, ${xs(1 / (1 + v))} cost`,
  petArenaCruc10: (v) => xs(1 + 2 * v),
  sushiRoG39: meatX,
  jellyRoG58: meatX,
  oreMunch4_2: meatX,
  vault65: meatX,
  fountain2_18: meatX,
  minehead5: costX,
  menagerieBoost20: (v) => `${costX(v)}, first upgrade only`,
  companion51: (v) => xs(1 + v),
};

const HIDDEN = new Set(["killsLeft50", "menagerieAoE"]);
function outside(m, why) {
  const rows = Object.entries(EXTERNAL)
    .filter(([k]) => !HIDDEN.has(k))
    .map(([k, e]) =>
      m.ext[k] == null
        ? row(e.label, `<span class="warn">not loaded</span>`, why[k] ? `${e.used} · ${why[k]}` : e.used)
        : !num(m.ext[k])
          ? row(e.label, "not owned", e.used).replace("<tr>", '<tr class="off">')
          : row(e.label, esc((SHOW[k] ?? amount)(num(m.ext[k]))), e.used),
    );
  return card("Outside bonuses", rows, null, true);
}

export function detailParts(m, why = {}) {
  return [
    ["meat", meat(m)],
    ["happiness", happiness(m)],
    ["charisma", charisma(m)],
    ["gifts", gifts(m)],
    ["dice", dice(m)],
    ["smoker", smoker(m)],
    ["coins", coins(m)],
    ["megaflesh", megaflesh(m)],
    ["outside", outside(m, why)],
  ];
}
