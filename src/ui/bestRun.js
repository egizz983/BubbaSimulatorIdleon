import { ATTRS, DEFAULT_STRATEGY } from "../sim/runner.js";
import { searchCharisma, runTime, DIMS } from "../sim/search.js";
import { createPool } from "../sim/workerPool.js";
import { BUBBA_UPG } from "../data/tables.js";
import { big } from "./format.js";

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const x = (v) => (v < 1000 ? String(Number(v.toPrecision(3))) : big(v));
const name = (n) => BUBBA_UPG[n].name.replace(/_/g, " ");

function clock(sec) {
  sec = Math.max(0, Math.round(sec));
  if (sec < 60) return `${sec} s`;
  if (sec < 3600) return `${Math.floor(sec / 60)} min ${sec % 60} s`;
  return `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`;
}

export function span(sec) {
  if (!Number.isFinite(sec)) return "never";
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.round((sec % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

export function setupBestRun(root, getSave) {
  root.innerHTML = `
    <h2>Best run</h2>
    <p class="note">Searches this account's fastest way to the next Megaflesh, from where it stands now: hundreds of runs of different charisma plans, weighted toward the best plan found so far but not held to it. Luck (2x levels, dice, smokes) moves a run by days, so every plan is played on the same many seeds.</p>
    <div class="brow">
      <label>Check in every
        <input id="br-checkin" type="number" min="10" max="1440" step="1" value="30" list="br-checkin-picks" inputmode="numeric"> minutes
        <datalist id="br-checkin-picks">
          <option value="15"></option>
          <option value="30"></option>
          <option value="60"></option>
          <option value="120"></option>
        </datalist>
      </label>
      <label title="How many runs the search plays. Each plan is played on the search seeds, the winner and the best-known plan again on the confirm seeds. Fewer runs is faster but trusts luck more; long runs (Megaflesh 21 and up) take many seconds each.">Search size
        <select id="br-size">
          <option value="4,8,2">Quick: about 120 runs</option>
          <option value="8,12,3">Small: about 250 runs</option>
          <option value="16,24,6" selected>Normal: about 500 runs</option>
          <option value="32,48,8">Thorough: about 1,000 runs</option>
        </select>
      </label>
      <button type="button" id="br-go">BruteForce</button>
      <button type="button" id="br-stop" hidden>Stop</button>
      <span id="br-progress" class="note"></span>
    </div>
    <div id="br-out"></div>`;

  const $ = (s) => root.querySelector(s);
  let pool = null;

  function idle() {
    pool?.terminate();
    pool = null;
    $("#br-go").hidden = false;
    $("#br-stop").hidden = true;
  }
  $("#br-stop").addEventListener("click", () => {
    idle();
    $("#br-progress").textContent = "Stopped.";
  });

  $("#br-go").addEventListener("click", async () => {
    idle();
    const save = getSave();
    const box = $("#br-checkin");
    const minutes = Math.min(1440, Math.max(10, Math.round(Number(box.value) || 30)));
    box.value = minutes;
    const checkIn = minutes * 60;
    const [seeds, confirm, randoms] = $("#br-size").value.split(",").map(Number);
    const began = performance.now();
    pool = createPool(save);
    $("#br-go").hidden = true;
    $("#br-stop").hidden = false;
    $("#br-out").innerHTML = "";
    let runs = 0, stage = "";
    const steps = Object.values(DIMS).reduce((n, v) => n + v.length - 1, 0);
    let expected = (1 + steps + randoms + 6) * seeds + 3 * confirm;
    const show = () => {
      if (runs >= expected) expected = Math.ceil(runs * 1.1);
      const elapsed = (performance.now() - began) / 1000;
      const left = runs >= 4 ? ((expected - runs) * elapsed) / runs : null;
      $("#br-progress").textContent = `${stage} - ${runs} of about ${expected} runs${left == null ? ", estimating the time" : `, about ${clock(left)} left`}`;
    };
    const mine = pool;
    try {
      const result = await searchCharisma({
        evaluate: async (strategies, seeds) => {
          const tasks = strategies.flatMap((st) => seeds.map((seed) => ({ strategy: { ...st, checkIn, start: "now" }, seed })));
          const before = runs;
          const got = await mine.run(tasks, (d) => ((runs = before + d), show()));
          return strategies.map((st, i) => seeds.map((_, k) => runTime(got[i * seeds.length + k], st)));
        },
        onStage: (text) => ((stage = text), show()),
        seeds,
        confirm,
        randoms,
      });
      stage = "Playing the best plan for its next steps";
      show();
      const strategy = { ...result.best.strategy, checkIn, start: "now", log: true };
      const full = await mine.run(result.confirmSeeds.map((seed) => ({ strategy, seed, full: true })));
      const timed = full.map((run, k) => ({ seed: result.confirmSeeds[k], run }));
      idle();
      $("#br-progress").textContent = `${result.tried} plans, ${runs + full.length} runs in ${((performance.now() - began) / 1000).toFixed(0)} s`;
      $("#br-out").innerHTML = results(strategy, timed, save, result);
      wireSteps($("#br-out"));
    } catch (e) {
      if (pool !== mine && e.message === "stopped") return;
      idle();
      $("#br-progress").textContent = e.message === "stopped" ? "Stopped." : `The search failed: ${e.message}`;
    }
  });

}

export function cleanSteps(log, bubba) {
  const out = [];
  let emul = Number(bubba[0][15]) || 0;
  let sel = Number(bubba[0][6]) || 0;
  let pendEmul = null, pendSel = null;
  let group = null;
  let t = -1;
  const flush = () => {
    if (pendEmul != null && pendEmul !== emul) out.push({ t, what: `Emulsify ${ATTRS[pendEmul - 1]}`, n: 1 }), (emul = pendEmul);
    if (pendSel != null && pendSel !== sel) out.push({ t, what: `Select ${ATTRS[pendSel - 1]} to level`, n: 1 }), (sel = pendSel);
    pendEmul = pendSel = null;
  };
  for (const st of log) {
    if (st.t !== t) {
      flush();
      group = null;
      t = st.t;
    }
    const em = st.what.match(/^Emulsify (\w+)$/);
    const se = st.what.match(/^Select (\w+) to level$/);
    if (em) {
      pendEmul = ATTRS.indexOf(em[1]) + 1;
      continue;
    }
    if (se) {
      pendSel = ATTRS.indexOf(se[1]) + 1;
      continue;
    }
    const isBuy = /^(Buy |Smoke$|Roll the dice$)/.test(st.what) && st.what !== "Buy Megaflesh";
    if (pendEmul != null || pendSel != null || !isBuy) group = null;
    flush();
    if (isBuy) {
      if (!group) group = new Map();
      const g = group.get(st.what);
      if (g) g.n += st.n;
      else {
        const step = { t, what: st.what, n: st.n };
        group.set(st.what, step);
        out.push(step);
      }
    } else out.push({ t, what: st.what, n: st.n });
  }
  return out;
}

function results(strategy, runs, save, search) {
  const done = runs.filter((r) => r.run.done).sort((a, b) => a.run.t - b.run.t);
  const failed = runs.length - done.length;
  if (!done.length) {
    return `<p class="warn">No run reached the Megaflesh within ${strategy.maxDays ?? DEFAULT_STRATEGY.maxDays} days.</p>`;
  }
  const ts = done.map((r) => r.run.t);
  const mean = ts.reduce((a, b) => a + b, 0) / ts.length;
  const typical = done[Math.floor((done.length - 1) / 2)];
  const head = `
    <p class="headline">${mean < 60 ? "Next Megaflesh: <b>now</b>, in this check-in" : `Next Megaflesh in about <b>${span(mean)}</b>`}
      <span class="note">(typical ${span(typical.run.t)}, best ${span(ts[0])}, worst ${span(ts[ts.length - 1])}, ${done.length} runs)</span></p>
    ${failed ? `<p class="warn">${failed} of ${runs.length} runs did not reach it within ${strategy.maxDays ?? DEFAULT_STRATEGY.maxDays} days.</p>` : ""}
    ${compare(search)}`;
  return `${head}<div class="brcards">${goals(strategy, typical.run, save)}${nextSteps(typical.run, save)}</div>`;
}

function compare(search) {
  const avg = (ts) => ts.reduce((a, b) => a + b, 0) / ts.length;
  if (search.best.label === search.base.label) {
    return `<p class="note">The best-known plan (${esc(search.base.label)}) is also this account's best: no plan of the ${search.tried} tried beat it clearly.</p>`;
  }
  const gain = avg(search.baseTimes) - avg(search.bestTimes);
  const d = search.baseTimes.map((t, i) => t - search.bestTimes[i]);
  const se = Math.sqrt(d.reduce((s, x) => s + (x - gain) ** 2, 0) / Math.max(1, d.length - 1) / d.length);
  if (gain < 2 * se) {
    return `<p class="note">Best plan for this account: <b>${esc(search.best.label)}</b>. No clear difference from the best-known plan (${esc(search.base.label)}): on ${d.length} seeds it came out ${span(Math.abs(gain))} ${gain >= 0 ? "sooner" : "later"}, but runs this long vary by about ${span(se * Math.sqrt(d.length))} each on luck alone.</p>`;
  }
  return `<p class="note">Best plan for this account: <b>${esc(search.best.label)}</b>, ${span(gain)} sooner than the best-known plan (${esc(search.base.label)}, ${span(avg(search.baseTimes))}) on the same ${search.baseTimes.length} seeds.</p>`;
}

function goals(strategy, run, save) {
  const endCha = run.end?.charisma ?? save.bubba[3];
  const lvAt = (a, cha) => Number(cha[a]) || 0;
  const worked = [];
  for (const [a, target] of strategy.charisma) {
    const lv = Math.min(120, target);
    worked.push({ a, lv, met: lvAt(a, endCha) >= lv });
    if (lvAt(a, endCha) < lv) break;
  }
  const rows = new Map();
  for (const w of worked) {
    if (!rows.has(w.a)) rows.set(w.a, []);
    rows.get(w.a).push(w);
  }
  const html = [...rows].map(([a, ws]) => {
    const now = lvAt(a, save.bubba[3]);
    const top = Math.max(...ws.map((w) => w.lv));
    const notes = ws.map((w) => {
      if (!w.met) return `levelling at the Megaflesh, ending at ${lvAt(a, endCha)}`;
      if (now >= w.lv) return `${w.lv} done`;
      const at = run.events.find((e) => e.what === `${ATTRS[a]} ${w.lv}`);
      return `${w.lv} at ${at ? span(at.t) : "the end"}`;
    });
    return `<tr><th>${ATTRS[a]} ${top}</th><td>now ${now}</td><td class="note">${notes.join("; then ")}</td></tr>`;
  });
  const e = run.end;
  const end = e
    ? `
      <tr><th>Pats</th><td>${e.pats}</td></tr>
      <tr><th>Gifts</th><td>${run.midGifts || 0} during the run, ${e.gifts} at the end</td></tr>
      <tr><th>Smokes</th><td>${run.smokes}</td></tr>
      <tr><th>Dice rolls</th><td>${run.rolls}</td></tr>
      <tr><th>Charisma</th><td>${e.charisma.map((l, a) => (l ? `${ATTRS[a]} ${l}` : "")).filter(Boolean).join(", ")}</td></tr>
      <tr><th>Meat/sec</th><td>${big(e.burstStart.rate)}</td></tr>
      <tr><th>Where it comes from</th><td class="note">${Object.entries(e.burstStart.parts)
        .map(([k, v]) => `${esc(k)} ×${x(v)}`)
        .join(", ")}</td></tr>`
    : "";
  return `<section class="card"><h3>Charisma goals</h3>
    <table>${html.join("")}</table>
    <h3 class="sub3">At the Megaflesh</h3>
    <table>${end}</table></section>`;
}

function nextSteps(run, save) {
  const steps = cleanSteps(run.steps || [], save.bubba);
  const items = [];
  let t = null;
  steps.forEach((st, i) => {
    if (st.t !== t) {
      t = st.t;
      items.push(`<li class="at" data-i="${i}">${t === 0 ? "Now" : `At ${span(t)}`}</li>`);
    }
    items.push(`<li class="st" data-i="${i}"><span class="k">${i + 1}.</span> ${esc(st.what)}${st.n > 1 ? ` <b>×${st.n}</b>` : ""}</li>`);
  });
  return `<section class="card steps"><h3>Next steps</h3>
    <p class="note">The typical run's actions in order, check-in by check-in. Luck changes the details after the first few check-ins: play again from your new save to refresh them.
      Show <select class="br-show"><option>50</option><option selected>100</option><option>250</option><option value="${steps.length}">all ${steps.length}</option></select></p>
    <ol class="steplist" data-total="${steps.length}">${items.join("")}</ol></section>`;
}

function showSteps(out, n) {
  for (const li of out.querySelectorAll(".steplist li")) li.hidden = Number(li.dataset.i) >= n;
}

function wireSteps(out) {
  const sel = out.querySelector(".br-show");
  if (!sel) return;
  showSteps(out, Number(sel.value));
  sel.addEventListener("change", () => showSteps(out, Number(sel.value)));
}
