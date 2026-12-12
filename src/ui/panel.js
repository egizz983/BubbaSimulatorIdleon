import { BUBBA_UPG, SPELUNKY } from "../data/tables.js";
import { amount, big, multi, multiplierInfo, timer, gameLines, gameText } from "./format.js";

export const STAGE = { w: 945, h: 470 };

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const at = (x, y, w, h) =>
  `left:${x}px;top:${y}px;${w != null ? `width:${w}px;` : ""}${h != null ? `height:${h}px;` : ""}`;
const lines = (s) => gameLines(s).map((l) => `<div>${esc(l)}</div>`).join("");

export function upgradeText(m, n) {
  const S = m.stuff;
  const b = S("TotUpgBonus", n);
  let t = BUBBA_UPG[n].desc;
  t = t.replace("{", amount(b));
  t = t.replace("}", multiplierInfo(1 + b / 100));
  if (n === 4 || n === 18 || n === 26) t = t.replace("$", String(Math.floor(1e4 * (1 - 1 / (1 + b / 100))) / 100));
  else if (n === 1) t = t.replace("$", String(S("DailyPetting")));
  else if (n === 5) t = t.replace("$", String(Math.round(100 * S("DailyPet_HappinessFromUpg")) / 100));
  if (n === 1 || n === 12) t = t.replace("~", timer(3600 - Number(m.bubba[0][13])));
  if (n === 15) t = t.replace("~", timer(Number(m.bubba[0][14])));
  return t;
}

function giftText(m, g) {
  const p = m.stuff("GiftPassiveBonus", g, 0);
  return String(SPELUNKY[40][g])
    .replace("{", String(Math.floor(p)))
    .replace("}", multi(1 + p / 100).replace("x", ""))
    .replace("貴貯", "");
}

const multiLabel = (cx, y, v) => `<div class="multi" style="${at(cx - 60, y - 12, 120)}">Multi: ${multi(v)}</div>`;

function happiness(m) {
  if (!m.stuff("T_FeatureUnlocked", 0)) return "";
  const rank = m.stuff("HappinessRank");
  const r = Math.floor(rank);
  const frac =
    r === 4
      ? Math.min(1, Math.max(0, (Math.log(Math.max(Math.pow(Math.max(1, m.bubba[0][1] / 30 + 1), 1.5), 1)) / 2.30259 - 4) / 3))
      : rank - r;
  return `
    <div class="zone happy rank${r}" style="${at(20, 10, 110, 60)}" title="Happiness ${amount(m.bubba[0][1])}">
      <div class="label">Happiness</div>
      <div class="bar"><div class="fill" style="width:${(frac * 100).toFixed(1)}%"></div></div>
      <div class="sub">Rank ${r} · ${amount(m.bubba[0][1])}</div>
    </div>
    ${multiLabel(76, 85, m.stuff("HappinessBonus"))}`;
}

function charisma(m) {
  if (!m.stuff("T_FeatureUnlocked", 1)) return "";
  const pt = (n, scale) => {
    const a = (Math.PI / 180) * (55 * n + 15 * Math.ceil(n / 3) + 235);
    return [183 + 41 * Math.cos(a) * scale, 59 + 41 * Math.sin(a) * scale];
  };
  const poly = (f) => [0, 1, 2, 3, 4, 5].map((n) => pt(n, f(n)).map((v) => v.toFixed(1)).join(",")).join(" ");
  const shape = poly((n) => Math.min(1, Math.max(2, m.bubba[3][n]) / 120));
  const sel = m.bubba[0][6];
  const emul = m.bubba[0][15];
  const names = SPELUNKY[36];
  const labels = [0, 1, 2, 3, 4, 5]
    .map((n) => {
      const [lx, ly] = pt(n, 1.18);
      const cls = ["cha", sel === n + 1 ? "sel" : "", emul === n + 1 ? "emul" : ""].join(" ");
      return `<div class="${cls}" style="${at(lx - 24, ly - 6, 48)}" title="${esc(gameText(names[n]))} Lv ${m.bubba[3][n]}: ${esc(chaBonus(m, n))}">${esc(names[n])}</div>`;
    })
    .join("");
  return `
    <svg class="hex" viewBox="0 0 ${STAGE.w} ${STAGE.h}" width="${STAGE.w}" height="${STAGE.h}">
      <polygon class="frame" points="${poly(() => 1)}"/>
      <polygon class="value" points="${shape}"/>
    </svg>${labels}`;
}

function chaBonus(m, n) {
  const b = m.stuff("CharismaBonus", n);
  return gameText(SPELUNKY[35][n])
    .replace("{", (Math.round(b * 100) / 100).toString())
    .replace("}", multi(1 + b / 100).replace("x", ""))
    .replace("$", (Math.floor(1e4 * (1 - 1 / (1 + b / 100))) / 100).toString())
    .trim();
}

function gifts(m) {
  if (!m.stuff("T_FeatureUnlocked", 2) || m.bubba[0][2] == 0) return "";
  const held = [m.bubba[0][2], m.bubba[0][3]].filter((g) => g >= 1);
  return `<div class="zone gifts" style="${at(232, 10, 100, 70)}">
      ${held.map((g) => `<div class="gift" title="${esc(giftText(m, g - 1))}">${esc(gameText(SPELUNKY[39][g - 1]))}</div>`).join("")}
    </div>`;
}

function dice(m) {
  if (!m.stuff("T_FeatureUnlocked", 3)) return "";
  const faces = m.bubba[4].filter((f) => f >= 1);
  return `<div class="zone dice" style="${at(344, 14, 104, 56)}" title="${m.stuff("Dice_Rolled")} dice, ${m.stuff("Dice_MaxSides")} sides, luck ${amount(m.stuff("Dice_Luck"))}">
      ${faces.map((f) => `<span class="die">${f}</span>`).join("") || `<span class="none">no roll</span>`}
    </div>${multiLabel(397, 85, m.stuff("Dice_Multi"))}`;
}

function smoker(m) {
  if (!m.stuff("T_FeatureUnlocked", 4)) return "";
  const xs = [449, 469, 490, 511, 532];
  const meats = xs
    .map((x, n) =>
      m.bubba[5][n] >= 1
        ? `<div class="meat t${n}" style="${at(x - 2, 22, 18, 18)}" title="Tier ${n + 1}: ${m.bubba[5][n]} x ${SPELUNKY[34][n]}%"></div>
           <div class="count" style="${at(461 + 21 * n - 15, 61 + (n % 2) * 10 - 10, 30)}">${m.bubba[5][n]}</div>`
        : "",
    )
    .join("");
  return `${meats}${multiLabel(504, 85, m.stuff("SmokeMeat_Multi"))}`;
}

function coins(m) {
  if (!m.stuff("T_FeatureUnlocked", 5)) return "";
  const kinds = ["Pennies", "Nickels", "Quarters", "Dollars"];
  return `${kinds
    .map((k, n) => `<div class="coin c${n}" style="${at(561, 24 + 14 * n - 12, 110)}">${k}: ${amount(m.bubba[0][9 + n])}</div>`)
    .join("")}${multiLabel(611, 85, m.stuff("SpareCoins_Multi"))}`;
}

function upgradeTiles(m, view) {
  const S = m.stuff;
  const meat = Number(m.bubba[0][0]);
  let out = "";
  for (let n = 0; n < S("TotalUpgTypesAvailable"); n++) {
    const x = S("Xupg", n);
    const y = S("Yupg", n);
    const cost = S("UpgCost", n);
    const u = BUBBA_UPG[n];
    const maxed = u.maxLevel !== 999 && m.bubba[1][n] >= u.maxLevel;
    const cls = ["tile", cost > meat ? "poor" : "", view.selected === n ? "sel" : "", maxed ? "maxed" : "", n === 8 ? "mega" : ""].join(" ");
    out += `<button class="${cls}" data-upg="${n}" style="${at(x, y, 90, 68)}">
        <span class="idx">${n + 1}</span>
        <span class="name">${esc(u.name)}</span>
        <span class="lv">Lv ${S("RealLV", n)}</span>
        <span class="cost">${maxed ? "MAX" : amount(cost)}</span>
      </button>`;
  }
  return out;
}

function giftChoice(m) {
  const k = m.stuff("GiftSelectionOptions");
  let out = `<div class="choose" style="${at(40, 96, 620, 24)}">Choose a gift</div>`;
  for (let n = 0; n < k; n++) {
    const x = 290 - 55.5 * (k - 1) + 111 * n;
    const taken = m.bubba[0][2] == n + 1;
    out += `<div class="giftcard ${taken ? "taken" : ""}" style="${at(x, 121, 109, 200)}">
        <div class="name">${esc(gameText(SPELUNKY[39][n]))}</div>
        <div class="desc">${lines(giftText(m, n))}</div>
      </div>`;
  }
  return out;
}

function progress(m) {
  const S = m.stuff;
  const n = S("TotalUpgTypesAvailable");
  const made = Number(m.bubba[0][4]);
  let frac = 1;
  let text = "All 28 upgrades unlocked";
  if (n < 28) {
    const lo = S("MeatProdREQ", n - 1);
    const hi = S("MeatProdREQ", Math.max(1, n));
    frac = Math.min(1, Math.max(0, (made - lo) / Math.max(1, hi - lo)));
    text = `${amount(made, 1e8)} / ${amount(S("MeatProdREQ", n), 1e8)}`;
  }
  return `<div class="progress" style="${at(33, 388, 624, 22)}" title="Meat produced this run, toward the next upgrade">
      <div class="fill" style="width:${(frac * 100).toFixed(2)}%"></div><span>${text}</span>
    </div>`;
}

function info(m, view) {
  if (view.selected >= 0) {
    const n = view.selected;
    return `<div class="info-name" style="${at(12, 404, 160, 22)}">${esc(BUBBA_UPG[n].name)} (Lv ${m.stuff("RealLV", n)})</div>
      <div class="info-desc" style="${at(170, 412, 485, 54)}">${lines(upgradeText(m, n))}</div>`;
  }
  if (view.mega >= 0) {
    const n = view.mega;
    const name = gameText(SPELUNKY[42][n]).replace("#", "").replace(/\s+/g, " ");
    return `<div class="info-name" style="${at(12, 404, 160, 22)}">${esc(name)}</div>
      <div class="info-desc" style="${at(170, 412, 485, 54)}">${lines(megaText(m, n))}</div>`;
  }
  return `<div class="info-desc hint" style="${at(170, 420, 485, 30)}">Click an upgrade or a Megaflesh to read it.</div>`;
}

function megaText(m, n) {
  let t = String(SPELUNKY[38][n]);
  if (n === 0) t = t.replace("$", multi(1 + (m.stuff("MegafleshOwned", 0) * m.stuff("TotalQTYofLVs")) / 100).replace("x", ""));
  if (n === 11) t = t.replace("$", (1 + 0.2 * m.stuff("MegafleshOwned", 11)).toFixed(2));
  return t.replace("#", String(Math.max(0, m.bubba[1][8] - 11)));
}

function megaflesh(m, view) {
  const owned = Number(m.bubba[1][8]);
  let out = "";
  for (let s = 0; s < 12; s++) {
    const x = 689 + 65 * (s % 4);
    const y = 8 + 65 * Math.floor(s / 4);
    const has = s < Math.min(12, owned);
    out += `<button class="mf ${has ? "own" : ""} ${view.mega === s ? "sel" : ""}" data-mf="${s}" style="${at(x, y, 60, 60)}" title="${esc(gameText(SPELUNKY[42][s]))}">
        ${has ? esc(gameText(SPELUNKY[42][s]).replace(/ ?MEGAFLESH/, "").replace("#", "").trim()) : ""}
      </button>`;
  }
  if (owned >= 12) out += `<div class="mfx" style="${at(880, 196, 58)}">x${owned - 11}</div>`;
  return out;
}

function meatCount(m) {
  const S = m.stuff;
  const rate = S("MeatsliceRate");
  return `<div class="meat-total" style="${at(700, 262, 240, 34)}">${amount(Number(m.bubba[0][0]), 9999999)}</div>
    <div class="meat-rate" style="${at(700, 298, 240, 18)}">${big(rate)} / sec</div>`;
}

function bubbaPat(m) {
  if (!m.stuff("T_FeatureUnlocked", 0)) return `<div class="bubba" style="${at(787, 350, 149, 103)}">Bubba</div>`;
  const left = m.stuff("DailyPetting") - Number(m.bubba[0][5]);
  return `<div class="bubba" style="${at(787, 350, 149, 103)}" title="+${amount(m.stuff("DailyPet_HappinessQTY"))} happiness a pat">
      Bubba<div class="pats">${left} pats left · refill in ${gameText(timer(3600 - Number(m.bubba[0][13])))}</div>
    </div>`;
}

export function renderPanel(m, view) {
  const main = m.stuff("DoWeNeedToSelectGift") ? giftChoice(m) : upgradeTiles(m, view);
  return `<div class="stage" style="width:${STAGE.w}px;height:${STAGE.h}px">
      <div class="area main" style="${at(8, 98, 674, 290)}"></div>
      <div class="area right" style="${at(684, 0, 261, 470)}"></div>
      ${happiness(m)}${charisma(m)}${gifts(m)}${dice(m)}${smoker(m)}${coins(m)}
      ${main}${progress(m)}${info(m, view)}
      ${megaflesh(m, view)}${meatCount(m)}${bubbaPat(m)}
    </div>`;
}
