import { BEST_KNOWN, DEFAULT_STRATEGY, seededRandom } from "./runner.js";

export const DIMS = {
  hustle: [0, 20, 40, 60],
  mindful: [90, 105, 120],
  rizz: [0, 20, 40, 60, 90, 120],
  joy: [0, 10],
  order: ["HMR", "MHR", "HRM"],
};
export const BASE_PLAN = { hustle: 40, mindful: 120, rizz: 60, joy: 0, order: "HMR" };

const HUSTLE = 0, RIZZ = 1, JOY = 2, MINDFUL = 4;

const TAIL = [
  [RIZZ, 120],
  [JOY, 120],
];

export function planStrategy(plan) {
  const part = { H: [HUSTLE, plan.hustle], M: [MINDFUL, plan.mindful], R: [RIZZ, plan.rizz] };
  const charisma = [...plan.order].map((k) => part[k]).filter(([, lv]) => lv > 0);
  if (plan.joy > 0) charisma.push([JOY, plan.joy]);
  charisma.push([HUSTLE, 120], ...TAIL);
  return { ...BEST_KNOWN, charisma, ...(plan.rizz > 0 ? {} : { resetEmulsify: HUSTLE }) };
}

export const planKey = (p) => Object.keys(DIMS).map((k) => p[k]).join("/");

export function planLabel(plan) {
  const name = { H: `Hustle ${plan.hustle}`, M: `Mindful ${plan.mindful}`, R: `Rizz ${plan.rizz}` };
  const lv = { H: plan.hustle, M: plan.mindful, R: plan.rizz };
  const parts = [...plan.order].filter((k) => lv[k] > 0).map((k) => name[k]);
  if (plan.joy > 0) parts.push(`Joy ${plan.joy}`);
  parts.push("Hustle");
  return parts.join(" > ");
}

function paired(a, b) {
  const d = a.map((x, i) => b[i] - x);
  const mean = d.reduce((s, x) => s + x, 0) / d.length;
  const sd = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, d.length - 1));
  return { mean, se: sd / Math.sqrt(d.length) };
}

const avg = (ts) => ts.reduce((s, x) => s + x, 0) / ts.length;

export async function searchCharisma({ evaluate, seeds = 16, confirm = 24, randoms = 6, rngSeed = 7, limitDays = 2000, onStage = () => {} }) {
  const rand = seededRandom(rngSeed);
  const searchSeeds = [...Array(seeds).keys()].map((i) => i + 1);
  const times = new Map();

  let bestMean = Infinity;
  const capped = (p) => ({ ...planStrategy(p), maxDays: Math.min(limitDays, (1.5 * bestMean) / 86400) });
  const full = (p) => ({ ...planStrategy(p), maxDays: limitDays });

  async function play(plans) {
    const fresh = [];
    for (const p of plans) if (!times.has(planKey(p)) && !fresh.some((q) => planKey(q) === planKey(p))) fresh.push(p);
    if (fresh.length) {
      const got = await evaluate(fresh.map(capped), searchSeeds);
      fresh.forEach((p, i) => times.set(planKey(p), got[i]));
      for (const ts of got) bestMean = Math.min(bestMean, avg(ts));
    }
    return plans.map((p) => times.get(planKey(p)));
  }

  onStage("Trying the best-known plan, every plan one step from it, and a few further off");
  const round = [BASE_PLAN];
  for (const [k, values] of Object.entries(DIMS)) for (const v of values) if (v !== BASE_PLAN[k]) round.push({ ...BASE_PLAN, [k]: v });
  for (let i = 0; i < randoms; i++) {
    const p = {};
    for (const [k, values] of Object.entries(DIMS)) p[k] = values[Math.floor(rand() * values.length)];
    round.push(p);
  }
  await play([BASE_PLAN]);
  const roundTimes = await play(round);
  let best = round[roundTimes.reduce((bi, ts, i) => (avg(ts) < avg(roundTimes[bi]) ? i : bi), 0)];

  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const [k, values] of Object.entries(DIMS)) {
      onStage(`Refining: ${k} (pass ${pass + 1})`);
      const options = values.map((v) => ({ ...best, [k]: v }));
      const ts = await play(options);
      const cur = times.get(planKey(best));
      let pick = null, pickMean = 0;
      options.forEach((p, i) => {
        if (planKey(p) === planKey(best)) return;
        const d = paired(cur, ts[i]);
        if (d.mean < -1.5 * d.se && d.mean < pickMean) (pick = p), (pickMean = d.mean);
      });
      if (pick) (best = pick), (moved = true);
    }
    if (!moved) break;
  }

  onStage("Confirming on fresh seeds");
  const confirmSeeds = [...Array(confirm).keys()].map((i) => 1001 + i);
  const same = planKey(best) === planKey(BASE_PLAN);
  const got = await evaluate(same ? [full(best)] : [full(best), full(BASE_PLAN)], confirmSeeds);
  const bestTimes = got[0], baseTimes = same ? got[0] : got[1];
  if (avg(baseTimes) < avg(bestTimes)) best = BASE_PLAN;
  const wrap = (p) => ({ plan: p, label: planLabel(p), strategy: full(p) });
  return {
    best: wrap(best),
    base: wrap(BASE_PLAN),
    bestTimes: planKey(best) === planKey(BASE_PLAN) ? baseTimes : bestTimes,
    baseTimes,
    confirmSeeds,
    tried: times.size,
  };
}

export const runTime = (run, strategy) => (run.done ? run.t : 1.5 * (strategy.maxDays ?? DEFAULT_STRATEGY.maxDays) * 86400);
