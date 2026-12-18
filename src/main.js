import { freshBubba, parseBubba } from "./sim/state.js";
import { createBubba, EXTERNAL } from "./sim/bubba.js";
import { renderPanel, STAGE } from "./ui/panel.js";
import { loadArt } from "./ui/bitmap.js";
import { detailParts } from "./ui/details.js";
import { artParts, animateSeal, squashSeal, phaseBubble, giftAt, giftTip, ART_STAGE } from "./ui/artPanel.js";
import { pat, clickAttribute, buy, chooseGift, decayStep, decayTickRuns, DECAY_STEPS, DECAY_STEP_MS, secondTick, madeStep, clockRefill, skipTime, MADE_STEPS, MADE_STEP_MS } from "./sim/actions.js";
import { loadSave, companionValue } from "./load/save.js";
import { setupBestRun } from "./ui/bestRun.js";

function openPanel(b) {
  if (b[1][0] == 0 && b[0][0] == 0) b[0][0] = 1;
  return b;
}

const STORE = "bubbaSim.loaded.v1";

const sim = {
  model: createBubba(openPanel(freshBubba()), {}),
  origin: "fresh",
  loaded: null,
  companion: "",
  view: { selected: -1, mega: -1 },
  art: null,
};

let stopSeal = () => {};
let squashAt = 0;
const stageSize = () => (sim.art ? ART_STAGE : STAGE);
const $ = (s) => document.querySelector(s);
const num = (v) => Number(v) || 0;
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function apply() {
  if (!sim.loaded) return;
  const ext = { ...sim.loaded.ext, companion51: sim.companion ? companionValue(sim.companion) : null };
  sim.model = createBubba(openPanel(sim.loaded.bubba.map((a) => a.slice())), ext);
  sim.origin = new Date(sim.loaded.at).toLocaleString();
}

function patch(root, parts) {
  const keys = parts.map(([k]) => k).join(",");
  if (root.dataset.parts !== keys) {
    root.innerHTML = parts.map(([k]) => `<div class="seg" data-seg="${k}"></div>`).join("");
    root.dataset.parts = keys;
    root._drawn = {};
  }
  const changed = [];
  for (const [k, html] of parts) {
    if (root._drawn[k] === html) continue;
    root.querySelector(`:scope > [data-seg="${k}"]`).innerHTML = html;
    root._drawn[k] = html;
    changed.push(k);
  }
  return changed;
}

function renderPanelArt() {
  const panel = $("#panel");
  let stage = panel.querySelector(":scope > .stage.art");
  if (!stage) {
    panel.innerHTML = `<div class="stage art" style="width:${ART_STAGE.w}px;height:${ART_STAGE.h}px"></div>`;
    stage = panel.firstElementChild;
    fit();
  }
  const changed = patch(stage, artParts(sim.model, sim.view));
  const tip = stage.querySelector(".giftmeat .tip");
  if (tip && tip.innerHTML !== giftTip()) tip.innerHTML = giftTip();
  if (changed.includes("pats")) phaseBubble(stage);
  if (changed.includes("seal")) {
    stopSeal();
    stopSeal = animateSeal(panel);
    if (squashAt) squashSeal(panel, performance.now() - squashAt);
  }
}

function render() {
  if (sim.art) renderPanelArt();
  else {
    $("#panel").innerHTML = renderPanel(sim.model, sim.view);
    fit();
  }
  renderStatus();
  patch($("#details"), detailParts(sim.model, sim.loaded?.why ?? {}));
  for (const b of document.querySelectorAll("#load .comp")) b.setAttribute("aria-pressed", String(b.dataset.comp === sim.companion));
  $("#load .companion").classList.toggle("unset", !sim.companion);
  $("#forget").hidden = !sim.loaded;
  $("#restore").hidden = !sim.loaded;
  $("#hourly").hidden = !sim.loaded;
  $("#skipbox").hidden = !sim.loaded;
  $("#bestrun").hidden = !sim.loaded;
}

function ago(sec) {
  if (sec < 60) return "just now";
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return `${d ? `${d}d ` : ""}${d || h ? `${h}h ` : ""}${m}m ago`;
}

function renderStatus() {
  const notBonus = ["killsLeft50", "menagerieAoE"];
  const missing = sim.model.missingExternal().filter((k) => !notBonus.includes(k));
  const taken = sim.loaded?.time?.savedAt;
  const origin =
    sim.origin === "fresh"
      ? "No save loaded."
      : taken
        ? `Save from ${new Date(taken * 1000).toLocaleString()} (${ago(Date.now() / 1000 - taken)}).`
        : `Save loaded ${esc(sim.origin)}.`;
  const html = `
    <span>${origin}</span>
    <span class="${missing.length ? "warn" : "ok"}" title="${esc(missing.map((k) => EXTERNAL[k].label).join("\n"))}">
      ${missing.length ? `${missing.length} of ${Object.keys(EXTERNAL).length - notBonus.length} outside bonuses not loaded: ${missing.length === 1 && missing[0] === "companion51" ? "set Companion 51 above" : "meat/sec and costs leave them out"}` : "All outside bonuses loaded"}
    </span>`;
  if ($("#status")._drawn !== html) $("#status").innerHTML = $("#status")._drawn = html;
}

function showError(msg) {
  const el = $("#loaderr");
  el.textContent = msg;
  el.hidden = !msg;
}

function fit() {
  const stage = $("#panel .stage");
  if (!stage) return;
  const S = stageSize();
  const k = Math.min(($("#panel").clientWidth || S.w) / S.w, 2);
  stage.style.transform = `scale(${k})`;
  $("#panel").style.height = `${S.h * k}px`;
}

function loadText(text, name) {
  showError("");
  if (!text.trim()) {
    showError("Paste your save data into the box first.");
    return false;
  }
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    showError("That is not valid save data. Copy the whole save and paste it again.");
    return false;
  }
  let got;
  try {
    got = loadSave(json);
  } catch (e) {
    showError("That is not an Idleon save.");
    return false;
  }
  sim.loaded = { ...got, file: name, at: Date.now() };
  sim.view = { selected: -1, mega: -1 };
  remember();
  apply();
  render();
  return true;
}

function remember() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ loaded: sim.loaded, companion: sim.companion }));
  } catch {
  }
}

function recall() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (!s?.loaded) return;
    s.loaded.bubba = parseBubba(s.loaded.bubba);
    sim.loaded = s.loaded;
    sim.companion = s.companion ?? "";
    apply();
  } catch {
    localStorage.removeItem(STORE);
  }
}

$("#loadbtn").addEventListener("click", () => {
  if (loadText($("#savetext").value, "the pasted save")) $("#savetext").value = "";
});
$("#load .companion").addEventListener("click", (ev) => {
  const b = ev.target.closest(".comp");
  if (!b) return;
  sim.companion = b.dataset.comp;
  remember();
  const refilled = sim.model.hourRefilled;
  sim.model = createBubba(sim.model.bubba, { ...sim.model.ext, companion51: sim.companion ? companionValue(sim.companion) : null });
  sim.model.hourRefilled = refilled;
  render();
});
const hourClock = (m) => Number(m.bubba[0][13]) || 0;
const refilledByClock = (m, before, t) => {
  if (hourClock(m) < before + t) m.hourRefilled = false;
};

$("#skip").addEventListener("click", () => {
  const min = Number($("#skipmin").value);
  if (!(min > 0)) return;
  const before = hourClock(sim.model);
  const t = Math.round(min * 60);
  skipTime(sim.model, t);
  refilledByClock(sim.model, before, t);
  render();
});
$("#hourly").addEventListener("click", () => {
  clockRefill(sim.model);
  sim.model.hourRefilled = false;
  render();
});
$("#restore").addEventListener("click", () => {
  apply();
  squashAt = 0;
  sim.view = { selected: -1, mega: -1 };
  render();
});
$("#forget").addEventListener("click", () => {
  localStorage.removeItem(STORE);
  sim.loaded = null;
  sim.model = createBubba(openPanel(freshBubba()), {});
  sim.origin = "fresh";
  sim.view = { selected: -1, mega: -1 };
  render();
});

setupBestRun($("#bestrun"), () => ({ bubba: sim.model.bubba.map((a) => a.slice()), ext: { ...sim.model.ext } }));

const within = (p, x0, x1, y0, y1) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;

function stagePoint(ev) {
  const st = $("#panel .stage");
  const r = st.getBoundingClientRect();
  const S = stageSize();
  return { x: ((ev.clientX - r.left) * S.w) / r.width, y: ((ev.clientY - r.top) * S.h) / r.height };
}

function tileAt(m, p) {
  const n = m.stuff("TotalUpgTypesAvailable") | 0;
  for (let s = 0; s < n; s++) {
    const X = m.stuff("Xupg", s), Y = m.stuff("Yupg", s);
    if (within(p, X, X + 90, Y, Y + 68)) return s;
  }
  return -1;
}

function release(p) {
  const m = sim.model, B = m.bubba, v = sim.view;
  if (within(p, 687, 784, 355, 439)) return;
  if (m.stuff("DoWeNeedToSelectGift") == 1 && within(p, 8, 682, 11, 467)) {
    const N = m.stuff("GiftSelectionOptions");
    for (let s = 0; s < N; s++) {
      const x0 = 290 - 55.5 * (N - 1) + 111 * s;
      if (within(p, x0, x0 + 109, 100, 376)) { chooseGift(m, s); break; }
    }
    return;
  }
  if (within(p, 132, 246, 11, 100) && m.stuff("T_FeatureUnlocked", 1) == 1) {
    sim.view = { selected: -1, mega: v.mega, charisma: !v.charisma };
    return;
  }
  if (within(p, 29, 658, 413, 461) && v.charisma) {
    clickAttribute(m, Math.round(Math.floor((p.x - 29) / 106) + 1));
    return;
  }
  if (within(p, 237, 353, 11, 100) && m.stuff("T_FeatureUnlocked", 2) == 1) {
    const s = giftAt(m, p);
    const open = v.gift >= 0;
    const gift = s >= 0 ? (v.gift === s ? -1 : s) : open ? -1 : 0;
    sim.view = { selected: -1, mega: v.mega, charisma: false, gift };
    return;
  }
  if (within(p, 8, 682, 11, 467)) {
    const s = tileAt(m, p);
    if (s < 0) sim.view = { selected: -1, mega: v.mega, charisma: false };
    else if (s === v.selected) {
      if (buy(m, s) && s === 8) sim.view = { selected: -1, mega: -1, charisma: false };
    }
    else sim.view = { selected: s, mega: -1, charisma: false };
    return;
  }
  if (within(p, 691, 946, 10, 200) && num(B[1][8]) > 0) {
    const k = Math.min(11, Math.max(0, Math.round(Math.floor((p.x - 690) / 65) + 4 * Math.floor((p.y - 9) / 65))));
    if (num(B[1][8]) > k) sim.view = { selected: -1, mega: v.mega === k ? -1 : k, charisma: false };
    return;
  }
  if (within(p, 787, 936, 350, 453) && pat(m)) {
    squashAt = performance.now();
    squashSeal($("#panel"), 0);
  }
}

const GAME_FPS = 65;
const hold = { on: false, wait: 30, count: 0, p: null, t: 0, acc: 0 };
function holdFrame(now) {
  if (!hold.on) return;
  hold.acc += ((now - hold.t) * GAME_FPS) / 1000;
  hold.t = now;
  let bought = false;
  for (; hold.acc >= 1; hold.acc -= 1) {
    hold.count += 1;
    if (hold.count >= hold.wait && within(hold.p, 8, 682, 11, 467)) {
      const s = tileAt(sim.model, hold.p);
      if (s >= 0 && s !== 8) {
        sim.view = { selected: s, mega: -1, charisma: false };
        buy(sim.model, s);
        hold.count = 0;
        hold.wait = Math.max(1, hold.wait / 1.15);
        bought = true;
      }
    }
  }
  if (bought) render();
  requestAnimationFrame(holdFrame);
}

$("#panel").addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0 || !sim.art) return;
  $("#panel").setPointerCapture(ev.pointerId);
  Object.assign(hold, { on: true, wait: 30, count: 0, p: stagePoint(ev), t: performance.now(), acc: 0 });
  requestAnimationFrame(holdFrame);
});
$("#panel").addEventListener("pointermove", (ev) => {
  if (hold.on) hold.p = stagePoint(ev);
});
$("#panel").addEventListener("pointerup", (ev) => {
  if (ev.button !== 0 || !hold.on) return;
  hold.on = false;
  release(stagePoint(ev));
  render();
});
$("#panel").addEventListener("pointercancel", () => (hold.on = false));

$("#panel").addEventListener("click", (ev) => {
  if (sim.art) return;
  const t = ev.target.closest("[data-upg],[data-mf]");
  if (!t) return;
  if (t.dataset.upg != null) sim.view = { selected: Number(t.dataset.upg), mega: -1 };
  else sim.view = { selected: -1, mega: Number(t.dataset.mf) };
  render();
});
window.addEventListener("resize", fit);

window.sim = {
  get model() {
    return sim.model;
  },
  load(bubba, ext = {}, origin = "a Bubba set from the console") {
    sim.model = createBubba(openPanel(parseBubba(bubba)), ext);
    sim.origin = origin;
    sim.view = { selected: -1, mega: -1 };
    render();
  },
  render,
};

let redrawQueued = false;
function redrawSoon() {
  if (redrawQueued) return;
  redrawQueued = true;
  requestAnimationFrame(() => {
    redrawQueued = false;
    render();
  });
}
setInterval(() => {
  if (!decayTickRuns(sim.model)) return;
  const m = sim.model;
  const before = hourClock(m);
  const rate = secondTick(m);
  refilledByClock(m, before, 1);
  redrawSoon();
  for (let s = 0; s < MADE_STEPS; s++)
    setTimeout(() => {
      if (sim.model !== m) return;
      madeStep(m, rate);
      redrawSoon();
    }, MADE_STEP_MS * s);
  for (let s = 0; s < DECAY_STEPS; s++)
    setTimeout(() => {
      if (sim.model !== m) return;
      const before = m.bubba[0][1];
      decayStep(m);
      if (m.bubba[0][1] !== before) redrawSoon();
    }, DECAY_STEP_MS * (s + 1));
}, 1000);

sim.art = await loadArt();
const icon = sim.art?.companion51;
$("#load").classList.toggle("noicon", !icon);
if (icon) for (const ic of document.querySelectorAll("#load .comp .ic")) ic.style.backgroundImage = `url("art/${icon.file}")`;
recall();
render();
