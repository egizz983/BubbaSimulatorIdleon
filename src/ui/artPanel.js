import { BUBBA_UPG, SPELUNKY } from "../data/tables.js";
import { img, text, textWidth, wrap, art } from "./bitmap.js";
import { amount, big, comma, multi, multiplierInfo, timer } from "./format.js";
import { upgradeText } from "./panel.js";
import { patsLeft } from "../sim/actions.js";
import { giftPreview } from "../sim/giftPreview.js";

export const ART_STAGE = { w: 965, h: 490 };

const N2L = "_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ肥肢肖肋肉職耐";
const B = (m) => m.bubba;
const num = (v) => Number(v) || 0;

const lvFont = (lv) => (1e3 <= lv ? 652 : 500 <= lv ? 651 : 100 <= lv ? 650 : 95);

function multiLine(cx, v) {
  const t = "Multi:" + multi(v);
  const w = textWidth(109, t);
  const x = Math.round(cx - (21 + w) / 2);
  return text(109, t, x, 85) + text(109, "蒂", x + w + 2, 81);
}

function happiness(m) {
  if (!m.stuff("T_FeatureUnlocked", 0)) return "";
  const rank = m.stuff("HappinessRank");
  const r = Math.floor(rank);
  const frac =
    r === 4
      ? Math.min(1, Math.max(0, 1 - (Math.log(Math.max(Math.pow(Math.max(1, num(B(m)[0][1]) / 30 + 1), 1.5), 1)) / 2.30259 - 4) / 3))
      : Math.min(1, Math.max(0, 1 - (rank - r)));
  const fill = art().images["BubbaHappybarFill.png"];
  return (
    img(`BubbaHappybar${r}.png`, 24, 22) +
    img(`BubbaHappyIcon${r}.png`, 39, 22) +
    img("BubbaHappybarFill.png", 29, 24, { h: fill.h * Math.floor(44 * frac) }) +
    multiLine(76, m.stuff("HappinessBonus"))
  );
}

function charisma(m, view) {
  if (!m.stuff("T_FeatureUnlocked", 1)) return "";
  let out = text(739, "!", 131, 22) + text(739, view.charisma ? "I" : "H", 221, 22);
  const xs = [149, 212, 226, 212, 146, 131];
  const ys = [22, 22, 56, 90, 90, 56];
  for (let n = 0; n < 6; n++) if (B(m)[0][15] == n + 1) out += text(739, N2L[28 + n], xs[n], ys[n]);
  const pts = [0, 1, 2, 3, 4, 5]
    .map((n) => {
      const a = 0.01745329251994278 * (55 * n + 15 * Math.ceil(n / 3) + 235);
      const k = Math.min(1, Math.max(2, num(B(m)[3][n])) / 120);
      return `${(183 + 41 * Math.cos(a) * k).toFixed(2)},${(59 + 41 * Math.sin(a) * k).toFixed(2)}`;
    })
    .join(" ");
  const names = SPELUNKY[36];
  const tip = [0, 1, 2, 3, 4, 5].map((n) => `${String(names[n]).replace(/_/g, " ")} Lv ${B(m)[3][n]}`).join("\n");
  return (
    out +
    `<svg class="hexfill" width="${ART_STAGE.w}" height="${ART_STAGE.h}"><polygon points="${pts}"/></svg>` +
    `<div class="hit chart" data-chart title="${tip}" style="left:132px;top:11px;width:114px;height:89px"></div>`
  );
}

function giftBox(m, s) {
  const g = num(B(m)[0][2 + s]);
  const a = art().images[`BubbaGift${g - 1}.png`];
  if (g < 1 || !a) return null;
  if (B(m)[0][3] == 0) return { x: 251, y: 24, w: a.w, h: a.h };
  const w = a.w * 0.65, h = a.h * 0.65;
  return { x: 234 + 45 * s + (a.w - w) / 2, y: 13 + 21 * s + (a.h - h) / 2, w, h };
}

export function giftAt(m, p) {
  for (let s = 1; s >= 0; s--) {
    const r = giftBox(m, s);
    if (r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return s;
  }
  return -1;
}

function gifts(m, view) {
  if (!m.stuff("T_FeatureUnlocked", 2) || B(m)[0][2] == 0) return "";
  let out = "";
  const two = B(m)[0][3] != 0;
  for (let s = 0; s < 2; s++) {
    const g = num(B(m)[0][2 + s]);
    if (g < 1) continue;
    const tip = `${SPELUNKY[39][g - 1]}`.replace(/_/g, " ");
    const cls = view.gift === s ? "a mfsel" : "a";
    out += two
      ? img(`BubbaGift${g - 1}.png`, 234 + 45 * s, 13 + 21 * s, { sx: 0.65, sy: 0.65, centered: true, title: tip, cls })
      : img(`BubbaGift${g - 1}.png`, 251, 24, { title: tip, cls });
  }
  out += text(739, view.gift >= 0 ? "I" : "H", 319, 22);
  return out + `<div class="hit chart" style="left:237px;top:11px;width:116px;height:89px"></div>`;
}

function giftInfo(m, s) {
  const g = num(B(m)[0][2 + s]);
  if (g < 1) return "";
  const p = m.stuff("GiftPassiveBonus", g - 1, 0);
  const t = String(SPELUNKY[40][g - 1])
    .replace("_@_貴貯_@_", ";")
    .replace("{", String(Math.floor(p)))
    .replace("}", multiplierInfo(1 + p / 100).replace("#", ""));
  const [a, b = ""] = t.split(";");
  return (
    text(739, "]]]]]", 28, 413) +
    text(472, String(SPELUNKY[39][g - 1]), 345, 416, { align: "center" }) +
    text(109, a, 345, 433, { align: "center" }) +
    text(109, b, 345, 449, { align: "center" })
  );
}

function dice(m) {
  if (!m.stuff("T_FeatureUnlocked", 3)) return "";
  const f = B(m)[4];
  let n = 0;
  for (let s = 0; s < 8; s++) if (num(f[s]) >= 1) n++;
  let out = "";
  for (let s = 0; s < 8; s++) {
    if (num(f[s]) < 1) continue;
    const x = Math.round(384 - 13 * Math.min(3, n - 1 - 4 * Math.floor(s / 4)) + 26 * (s - 4 * Math.floor(s / 4)));
    const y = Math.round(38 - 14 * Math.floor(n / 5) + 28 * Math.floor(s / 4));
    out += img(`BubbaDice${Math.round(num(f[s]))}.png`, x, y);
  }
  return out + multiLine(397, m.stuff("Dice_Multi"));
}

function smoker(m) {
  if (!m.stuff("T_FeatureUnlocked", 4)) return "";
  const xs = [449, 469, 490, 511, 532];
  let out = "";
  for (let n = 0; n < 5; n++) {
    if (num(B(m)[5][n]) < 1) continue;
    out += img(`BubbaSmokedmeat${n}.png`, xs[n], 22);
  }
  for (let n = 0; n < 5; n++) {
    if (num(B(m)[5][n]) <= 0) continue;
    out += text(80, "" + B(m)[5][n], 461 + 21 * n, 61 + (n % 2) * 10, { align: "center" });
  }
  return out + multiLine(504, m.stuff("SmokeMeat_Multi"));
}

function coins(m) {
  if (!m.stuff("T_FeatureUnlocked", 5)) return "";
  let out = "";
  for (let n = 0; n < 4; n++) {
    const v = num(B(m)[0][9 + n]);
    const [font, t] =
      n === 0
        ? [322, (9999 < v ? "PENNY;" : "PENNIES;") + comma(v)]
        : n === 1
          ? [319, (9999 < v ? "NIKEL;" : "NICKELS;") + comma(v)]
          : n === 2
            ? [323, (999 < v ? "QUARTER;" : "QUARTERS;") + comma(v)]
            : [324, "DOLLARS;" + comma(v)];
    out += text(font, t, 561, 24 + 14 * n);
  }
  return out + multiLine(611, m.stuff("SpareCoins_Multi"));
}

function tiles(m, view) {
  const S = m.stuff;
  const meat = num(B(m)[0][0]);
  let out = "";
  for (let n = 0; n < S("TotalUpgTypesAvailable"); n++) {
    const X = S("Xupg", n);
    const Y = S("Yupg", n);
    const cost = S("UpgCost", n);
    const lv = S("RealLV", n);
    const f = lvFont(lv);
    const name = BUBBA_UPG[n].name.replace(/ /g, "_");
    out += text(739, "|", X, Y);
    if (view.selected === n) out += text(739, "?", X - 1, Y - 1);
    if (meat < cost) out += text(739, "J", X, Y);
    out += text(739, N2L[n], X + 5, Y + 19);
    out += text(f, name, X + 46, Y + 2, { align: "center", spacing: -1 });
    out += text(f, "誠" + lv, X + 88, Y + 29, { align: "right" });
    const c = 1e6 > cost ? comma(cost) : big(cost);
    const cf = meat < cost ? 473 : 591;
    const cw = textWidth(cf, c);
    const cx = Math.round(X + (46 - (23 + cw) / 2));
    out += text(cf, c, cx, Y + 49) + text(cf, "蒂", Math.round(cx + cw + 3), Y + 46);
    out += `<div class="hit upg" data-upg="${n}" style="left:${X}px;top:${Y}px;width:90px;height:68px"></div>`;
  }
  return out;
}

function giftChoice(m) {
  const k = m.stuff("GiftSelectionOptions");
  let out = "";
  for (let n = 0; n < k; n++) {
    const x0 = 290 - 55.5 * (k - 1) + 111 * n;
    const p = m.stuff("GiftPassiveBonus", n, 0);
    const desc = String(SPELUNKY[40][n])
      .replace("{", "" + Math.floor(p))
      .replace("}", multiplierInfo(1 + p / 100));
    const taken = B(m)[0][2] == n + 1;
    out += `<div class="${taken ? "dim" : ""}">`;
    out += text(739, "U", Math.round(x0), 195);
    out += img(`BubbaGift${n}.png`, 307 - 55.5 * (k - 1) + 111 * n, 121);
    out += text(472, SPELUNKY[39][n], x0 + 54.5, 204, { align: "center" });
    wrap(109, desc, 91).forEach((l, r) => (out += text(109, l, x0 + 56.5, 233 + 17 * r, { align: "center" })));
    out += "</div>";
  }
  return out;
}

function progress(m) {
  const S = m.stuff;
  const n = S("TotalUpgTypesAvailable");
  const made = num(B(m)[0][4]);
  let frac = 1;
  let t = "]";
  if (n < 28) {
    const lo = S("MeatProdREQ", n - 1);
    const hi = S("MeatProdREQ", Math.max(1, n));
    frac = Math.min(1, Math.max(0, (made - lo) / Math.max(1, hi - lo)));
    const req = S("MeatProdREQ", n);
    t = (1e8 > made ? comma(made) : big(made)) + "/" + (1e8 > req ? comma(req) : big(req));
  }
  const bar = art().images["BubbaTotalBar.png"];
  return img("BubbaTotalBar.png", 38, 402, { w: bar.w * Math.floor(624 * frac) }) + text(80, t, 345, 399, { align: "center" });
}

function bonusStrip(m) {
  let out = "";
  for (let n = 0; n < 8; n++) {
    const x = 33 + 160 * Math.floor(n / 2);
    const y = 413 + 24 * (n % 2);
    let t = String(SPELUNKY[32][n]);
    let v = 0;
    if (n > 0) v = m.stuff("BubbaRoG_Bonuses", n);
    else {
      v = 60 * m.stuff("MeatsliceRate");
      t = t.replace("{", 1e6 > v ? comma(v) : big(v));
    }
    t = t.replace("{", 100 <= v ? comma(v) : "" + Math.round(10 * v) / 10);
    out += 0 < v ? text(109, t, x + 26, y + 8) : text(739, "@", x, y);
  }
  return out;
}

const EMULSIFIED_ICON = '}"></$';
const traitFont = (lv) => (100 <= lv ? 652 : 50 <= lv ? 651 : 10 <= lv ? 650 : 95);

function charismaStrip(m) {
  const b = B(m);
  const sel = num(b[0][6]);
  let out = text(739, "]]]]]", 28, 413) + text(739, "KLLLLLLLLLM", 58, 363);
  if (sel >= 1) {
    out += text(739, b[0][15] == sel ? "=" : "N", Math.round(28 + 106 * (sel - 1)), 414);
    const name = SPELUNKY[36][sel - 1];
    const msg =
      120 <= num(b[3][sel - 1])
        ? `Your_selected_Attribute_(${name})_is_MAX_LEVEL!`
        : `Your_selected_Attribute_(${name})_will_level_up_in_${timer(
            Math.max(0, (m.stuff("CharismaTraitREQ") - num(b[0][8])) / m.stuff("CharismaTraitSPD")),
          )}`;
    out += text(472, msg, 344, 372, { align: "center" });
  } else {
    out += text(472, "Select_an_Attribute_below_to_start_leveling_up!", 344, 372, { align: "center" });
    let arrows = "";
    for (let n = 0; n < 6; n++) arrows += text(472, "脚", 71 + 106 * n, 388);
    out += `<div class="bobber" style="animation-duration:${360 / 130}s;animation-delay:${-((performance.now() / 1000) % (360 / 130))}s">${arrows}</div>`;
  }
  for (let n = 0; n < 6; n++) {
    const lv = num(b[3][n]);
    const icon = b[0][15] == n + 1 ? EMULSIFIED_ICON[n] : N2L[41 + n];
    out += text(739, icon, 49 + 106 * n, 418, { align: "center" });
    out += text(traitFont(lv), String(SPELUNKY[36][n]), 96 + 106 * n, 415, { align: "center" });
    out += text(80, `|_${Math.round(lv)}`, 96 + 106 * n, 432, { align: "center" });
    const v = m.stuff("CharismaBonus", n);
    const t = String(SPELUNKY[35][n])
      .replace("{", `${Math.round(v)}`)
      .replace("}", multiplierInfo(1 + v / 100).replace("#", ""))
      .replace("$", `${Math.floor(1e3 * (1 - 1 / (1 + v / 100))) / 10}`);
    out += text(109, t, 83 + 106 * n, 448, { align: "center" });
    if (n === 0) {
      const w = textWidth(109, t.replace("___", ""));
      out += text(109, "蒂", Math.round(106 * n - textWidth(109, t) / 2 + w + 72), 445);
    }
    const x0 = 29 + 106 * n;
    out += `<div class="hit attr" data-attr="${n + 1}" style="left:${x0}px;top:413px;width:${Math.min(106, 658 - x0)}px;height:48px"></div>`;
  }
  return out;
}

function info(m, view) {
  if (view.charisma) return charismaStrip(m);
  if (view.gift >= 0) return giftInfo(m, view.gift);
  if (view.selected >= 0) {
    const n = view.selected;
    const lv = m.stuff("RealLV", n);
    const f = lvFont(lv);
    const name = BUBBA_UPG[n].name.replace(/ /g, "_") + "_(誠" + lv + ")";
    const lines = wrap(109, upgradeText(m, n), 485);
    let out = text(739, "]]]]]", 28, 413);
    out += text(f, name, Math.round(5 + 87 - textWidth(f, name, -1) / 2), 415, { spacing: -1 });
    lines.forEach((l, i) => (out += text(109, l, 413, Math.round(432 + 16 * i - 8 * (lines.length - 1)), { align: "center" })));
    return out;
  }
  if (view.mega >= 0) {
    const n = view.mega;
    const lines = wrap(109, megaText(m, n), 485);
    let out = text(739, "]]]]]", 28, 413);
    out += text(109, String(SPELUNKY[42][n]).replace("#", "").replace(/__+/g, "_"), 92, 415, { align: "center" });
    lines.forEach((l, i) => (out += text(109, l, 413, Math.round(432 + 16 * i - 8 * (lines.length - 1)), { align: "center" })));
    return out;
  }
  return bonusStrip(m);
}

function megaText(m, n) {
  let t = String(SPELUNKY[38][n]);
  if (n === 0) t = t.replace("$", multiplierInfo(1 + (m.stuff("MegafleshOwned", 0) * m.stuff("TotalQTYofLVs")) / 100));
  if (n === 11) t = t.replace("$", (1 + 0.2 * m.stuff("MegafleshOwned", 11)).toFixed(2));
  return t;
}

function patsBubble(m) {
  const b = art().patsBubble;
  if (!b || !m.stuff("T_FeatureUnlocked", 0)) return "";
  const left = patsLeft(m);
  const n = comma(left);
  const cx = Math.round(b.w / 2) - 3;
  return `<div class="patsbub" style="left:690px;top:361px;width:${b.w}px;height:${b.h}px">
      <img class="a" src="art/${b.file}" alt="" draggable="false" style="left:0;top:0;width:${b.w}px;height:${b.h}px">
      ${text(109, "Pats_Left:", cx, 14, { align: "center" })}
      ${text(336, n, cx, 34, { align: "center" })}
    </div>`;
}
const BOB_PERIOD = 360 / (1.3 * 50 * 1.6);

export function phaseBubble(root) {
  const el = root.querySelector(".patsbub");
  if (el) el.style.animationDelay = `${-((performance.now() / 1000) % BOB_PERIOD)}s`;
}

function megaGrid(m, view) {
  const owned = num(B(m)[1][8]);
  let out = "";
  for (let s = 0; s < 12; s++) {
    const x = 689 + 65 * (s % 4);
    const y = 8 + 65 * Math.floor(s / 4);
    out += img("BubbaMFbox.png", x, y);
    if (s < Math.min(12, owned)) out += img(`BubbaMF${s}.png`, x, y, { cls: view.mega === s ? "a mfsel" : "a" });
    out += `<div class="hit" data-mf="${s}" title="${String(SPELUNKY[42][s]).replace(/_/g, " ").replace("#", "")}" style="left:${x}px;top:${y}px;width:65px;height:65px"></div>`;
  }
  out += text(726, "Z", 926, owned > 0 ? (owned > 8 && view.mega < 0 ? 204 : Math.round(145 + 65 * Math.floor((Math.min(12, owned) - 1) / 4))) : 2);
  if (owned >= 12) out += text(251, "" + Math.round(owned - 11), 943, 185, { align: "right" });
  return out;
}

let tipHtml = "";

export const giftTip = () => tipHtml;

const GIFT_TIP_BOX = `<div class="hit giftmeat" style="left:906px;top:206px;width:15px;height:18px"><div class="tip"></div></div>`;

function giftMeat(m) {
  tipHtml = "";
  if (!m.stuff("T_FeatureUnlocked", 2) || num(B(m)[0][2]) < 1) return "";
  const p = giftPreview(m);
  const word = (n) => (n === 1 ? "Gift" : "Gifts");
  let out = `<div class="giftbox" style="left:692px;top:205px;width:230px;height:56px"></div>`;
  p.rows.forEach((r, i) => {
    const y = 210 + 16 * i;
    const t =
      r.opened === 0
        ? `${r.want}_${word(r.want)}:_can't_afford`
        : `${r.want}_${word(r.want)}:_+${amount(r.meat)}${r.opened < r.want ? `_(only_${r.opened})` : ""}`;
    out += text(109, t, 700, y);
  });
  const tip = [
    p.emulsify ? `1. Joy emulsified, then ${p.pats} pats` : `1. ${p.pats} pats (no emulsify without the 5th Megaflesh)`,
    p.emulsify ? "2. Hustle emulsified" : "2. -",
    "3. Open Gift",
    "",
    "After gifts opened:",
    ...p.rows.map((r) => `${r.want} ${word(r.want)}: ${r.net >= 0 ? "+" : "-"}${amount(Math.abs(r.net))} (cost ${amount(r.cost)})`),
  ];
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  tipHtml = tip.map(esc).join("<br>");
  return out + text(109, "?", 910, 208);
}

function meatBubble(m) {
  const meat = num(B(m)[0][0]);
  const t = 9999999 > meat ? comma(Math.ceil(meat)) : big(meat);
  return (
    img("BubbaBub.png", 710, 265) +
    text(336, "蒂", Math.round(774 + (13 * t.length) / 2), 280) +
    text(336, t, Math.round(772 - (13 * t.length) / 2), 293)
  );
}

function seal() {
  const s = art().seal;
  const w = s.frameWidth * 2;
  const h = s.frameHeight * 2;
  const x = 830 + s.frameWidth / 2 - w / 2;
  const y = 397 + s.frameHeight / 2 - h / 2;
  return `<div class="seal" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;
      background-image:url(art/${s.file});background-size:${s.framesAcross * w}px auto"></div>`;
}

function patBox(m) {
  const pats = m.stuff("T_FeatureUnlocked", 0) ? `${patsLeft(m)} pats left` : "Bubba";
  return `<div class="hit pat" data-pat title="${pats}" style="left:787px;top:350px;width:149px;height:103px"></div>`;
}

const elasticOut = (e) =>
  0 == e ? 0 : 1 == e ? 1 : Math.exp(-6.931471805599453 * e) * Math.sin((6.283185307179586 * (0.001 * e - 75e-6)) / 3e-4) + 1;

export function squashSeal(root, elapsed = 0) {
  const el = root.querySelector(".seal");
  if (!el || elapsed >= 1000) return;
  const N = 40;
  const frames = [];
  for (let i = 0; i <= N; i++) {
    const k = elasticOut(i / N);
    frames.push({ transform: `scale(${1.2 + (1 - 1.2) * k}, ${0.84 + (1 - 0.84) * k})` });
  }
  el.animate(frames, { duration: 1000, easing: "linear" }).currentTime = elapsed;
}

export function artParts(m, view) {
  const main = m.stuff("DoWeNeedToSelectGift") ? giftChoice(m) : tiles(m, view);
  return [
    ["bg", `<div class="world"></div>${img("BubbaBG.png", 0, 0)}`],
    ["happiness", happiness(m)],
    ["charisma", charisma(m, view)],
    ["gifts", gifts(m, view)],
    ["dice", dice(m)],
    ["smoker", smoker(m)],
    ["coins", coins(m)],
    ["main", main],
    ["progress", progress(m)],
    ["info", info(m, view)],
    ["mega", megaGrid(m, view)],
    ["giftmeat", giftMeat(m)],
    ["gifttip", tipHtml ? GIFT_TIP_BOX : ""],
    ["meat", meatBubble(m)],
    ["bg2", img("BubbaBG2.png", 597, 429)],
    ["pats", patsBubble(m)],
    ["seal", seal()],
    ["patbox", patBox(m)],
  ];
}

let frame = 0;

export function animateSeal(root) {
  const s = art()?.seal;
  if (!s) return () => {};
  let timer = 0;
  const step = () => {
    const el = root.querySelector(".seal");
    if (el) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      el.style.backgroundPosition = `-${(frame % s.framesAcross) * w}px -${Math.floor(frame / s.framesAcross) * h}px`;
    }
    const d = s.durations[frame] ?? 100;
    frame = (frame + 1) % s.frameCount;
    timer = setTimeout(step, d);
  };
  step();
  return () => clearTimeout(timer);
}
