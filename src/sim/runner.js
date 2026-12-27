import { BUBBA_UPG } from "../data/tables.js";
import { createBubba } from "./bubba.js";
import { buy, clickAttribute, chooseGift, clockRefill, freshRun, pat, patsNow, skipTime } from "./actions.js";

const num = (v) => Number(v) || 0;

export const GIFT_NAMES = { 1: "Beeg Slice", 2: "+200 happiness", 3: "a charisma level", 4: "a dice roll", 5: "Slabcakes", 6: "bonus levels" };

function logStep(m, what) {
  if (!m.log) return;
  const last = m.log[m.log.length - 1];
  if (last && last.t === m.logT && last.what === what) last.n++;
  else m.log.push({ t: m.logT, what, n: 1 });
}

function buyStep(n) {
  if (n === OPEN_GIFT) return "Open a gift";
  if (n === DICE_ROLL) return "Roll the dice";
  if (n === SMOKER) return "Smoke";
  return `Buy ${BUBBA_UPG[n].name.replace(/_/g, " ")}`;
}

export const ATTRS = ["Hustle", "Rizz", "Joy", "Courage", "Mindful", "Savvy"];

const MEGAFLESH = 8;
const OPEN_GIFT = 10;
const DICE_ROLL = 12;
const SMOKER = 15;
const CHARISMA = 6;
const SUPER_CHART = 13;
const MORE_DICE = 14;
const MORE_SIDES = 16;

const KEPT = new Set([3, MEGAFLESH, 9]);

export const boughtLevels = (m) => m.bubba[1].reduce((s, l, n) => (KEPT.has(n) ? s : s + num(l)), 0);

export const SMOKE_CAP = (7200 * 8.9) / 1.1;

const SPECIAL = new Set([3, MEGAFLESH, OPEN_GIFT, DICE_ROLL, SMOKER]);

const UTILITY = [1, 5, 6, 9, 14, 16, 17, 20, 21, 22, 25, 27];

const GROWTH = [...Array(28).keys()].filter((n) => !SPECIAL.has(n) && !UTILITY.includes(n));

const PRICE_CUTTERS = [26, 18, 4];

export const DEFAULT_STRATEGY = {
  charisma: [
    [4, 120],
    [1, 120],
    [0, 110],
    [2, 120],
  ],
  buyEmulsify: 4,
  idleEmulsify: 0,
  resetEmulsify: 1,
  patEmulsify: null,
  ratio: null,
  start: "reset",
  checkIn: 3600,
  hold: true,
  diceShare: 0.1,
  utilShare: 0.1,
  utilShares: {},
  patMidRun: false,
  midGift: null,
  cheapFirst: false,
  cheapShare: null,
  midGiftCap: null,
  midGiftFrom: null,
  smokeKeys: [25, 27, 22],
  smokeEarly: 0,
  smokeEvery: 0,
  smokeShare: 0.1,
  endGap: 10,
  endWait: 12 * 3600,
  endShare: 0.5,
  gifts: [1, 5, 2, 3, 4, 6],
  opening: null,
  superShare: 0,
  maxDays: 120,
  allIn: [0.25, 0.5, 0.75, 0.9, 1],
  allInGap: 10,
  allInRetry: null,
  log: false,
};

export const BEST_KNOWN = {
  charisma: [
    [0, 40],
    [4, 120],
    [2, 10],
    [1, 60],
    [0, 120],
    [1, 120],
    [2, 120],
  ],
  hold: false,
  checkIn: 1800,
  utilShares: { 25: 0.5 },
  midGift: 0.25,
  giftBurst: { gifts: 1 },
  patEmulsify: 2,
  cheapFirst: "exact",
  smokeEarly: 0,
  smokeEvery: 0,
  smokeShare: 0.1,
  endWait: 0,
  opening: { tile: 13, minGain: 0.03 },
  superShare: 0.25,
};

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const unlocked = (m, n) => n < m.stuff("TotalUpgTypesAvailable");
const atMax = (m, n) => {
  const max = num(BUBBA_UPG[n].maxLevel);
  return max !== 999 && num(m.bubba[1][n]) >= max;
};
const canBuy = (m, n) => unlocked(m, n) && !atMax(m, n) && num(m.bubba[0][0]) >= m.stuff("UpgCost", n);

const charismaOpen = (m) => m.stuff("T_FeatureUnlocked", 1) === 1;
const charismaFlows = (m) => charismaOpen(m) && m.stuff("TotalUpgTypesAvailable") > 5;

function levelling(m, S) {
  if (S.ratio) {
    const a = ratioPick(m, S);
    if (a !== null) return a;
  }
  for (const [a, target] of S.charisma) if (num(m.bubba[3][a]) < Math.min(120, target)) return a;
  return null;
}

function ratioPick(m, S) {
  const { weights, caps } = S.ratio;
  const lv = (a) => num(m.bubba[3][a]);
  const open = (a) => weights[a] > 0 && lv(a) < Math.min(120, caps[a]);
  if (m.ratioPick != null && open(m.ratioPick)) return m.ratioPick;
  let best = null;
  for (let a = 0; a < 6; a++) {
    if (open(a) && (best === null || lv(a) / weights[a] < lv(best) / weights[best] || (lv(a) / weights[a] === lv(best) / weights[best] && weights[a] > weights[best]))) best = a;
  }
  m.ratioPick = best;
  return best;
}

function keepLevelling(m, S) {
  if (!charismaOpen(m)) return;
  const a = levelling(m, S);
  if (a !== null && num(m.bubba[0][6]) !== a + 1) {
    clickAttribute(m, a + 1);
    logStep(m, `Select ${ATTRS[a]} to level`);
  }
}

function emulsify(m, S, a) {
  if (a == null || !charismaOpen(m) || m.stuff("MegafleshOwned", 5) !== 1) return;
  const B = m.bubba;
  if (num(B[0][15]) !== a + 1) {
    if (num(B[0][6]) !== a + 1) clickAttribute(m, a + 1);
    clickAttribute(m, a + 1);
    logStep(m, `Emulsify ${ATTRS[a]}`);
  }
  keepLevelling(m, S);
}

function pickGifts(m, S) {
  for (let guard = 0; guard < 4 && m.stuff("DoWeNeedToSelectGift"); guard++) {
    const offered = m.stuff("GiftSelectionOptions");
    const have = [m.bubba[0][2], m.bubba[0][3]].map(num);
    const g = S.gifts.find((id) => id <= offered && !have.includes(id));
    if (g == null) return;
    chooseGift(m, g - 1);
    logStep(m, `Pick the gift ${GIFT_NAMES[g]}`);
  }
}

function timeToGoal(m) {
  const rate = m.stuff("MeatsliceRate");
  const left = m.stuff("UpgCost", MEGAFLESH) - num(m.bubba[0][0]);
  return left <= 0 ? 0 : rate > 0 ? left / rate : Infinity;
}

function bestGrowth(m, skip = null) {
  const B = m.bubba;
  const now = timeToGoal(m);
  let best = -1;
  let bestT = now;
  for (const n of GROWTH) {
    if (skip?.has(n) || !canBuy(m, n)) continue;
    const cost = m.stuff("UpgCost", n);
    B[1][n] = num(B[1][n]) + 1;
    B[0][0] = num(B[0][0]) - cost;
    const t = timeToGoal(m);
    B[1][n] = num(B[1][n]) - 1;
    B[0][0] = num(B[0][0]) + cost;
    if (t < bestT * (1 - 1e-12)) {
      bestT = t;
      best = n;
    }
  }
  return best;
}

function doBuy(m, n, run) {
  if (!buy(m, n)) return false;
  logStep(m, buyStep(n));
  run.buys++;
  run.bought[n] = (run.bought[n] || 0) + 1;
  return true;
}

function note(run, what) {
  if (!run.events.some((e) => e.what === what)) run.events.push({ t: run.t, what });
}

function holding(m, S) {
  if (!S.hold || !charismaFlows(m) || !S.charisma.length) return false;
  const [a, target] = S.charisma[0];
  return num(m.bubba[3][a]) < Math.min(120, target);
}

function smokeKeysOwned(m, S) {
  return S.smokeKeys.every((n) => m.stuff("RealLV", n) > 0);
}

export function rateBreakdown(m) {
  const S = (e, t, i) => m.stuff(e, t, i);
  const x = (k) => num(m.ext[k]);
  const fish = Math.log(Math.max(x("fishPow"), 1)) / 2.30259;
  const parts = {
    slices: S("TotUpgBonus", 0) + S("TotUpgBonus", 7) + S("TotUpgBonus", 23),
    meatUpgrades: 1 + (S("TotUpgBonus", 2) + S("TotUpgBonus", 11) + S("TotUpgBonus", 19) + S("TotUpgBonus", 24) * fish) / 100,
    happiness: S("HappinessBonus"),
    dice: S("Dice_Multi"),
    smoker: S("SmokeMeat_Multi"),
    hustle: 1 + S("CharismaBonus", 0) / 100,
    megaflesh: 1 + (S("MegafleshOwned", 0) * S("TotalQTYofLVs")) / 100,
    giftPassive: 1 + S("GiftPassiveBonus", 0, 999) / 100,
    coins: S("SpareCoins_Multi"),
    outside:
      (1 + 2 * x("eventShop58")) *
      (1 + 2 * x("petArenaCruc10")) *
      (1 + x("sushiRoG39") / 100) *
      (1 + x("jellyRoG58") / 100) *
      (1 + x("oreMunch4_2") / 100) *
      (1 + x("vault65") / 100) *
      (1 + x("fountain2_18") / 100),
  };
  return parts;
}

function finish(m, S, run, spend = 0) {
  const trial = createBubba(
    m.bubba.map((a) => a.slice()),
    m.ext,
    seededRandom((Math.imul(m.seed | 0, 2654435761) ^ Math.imul(Math.round(run.t / 60), 40503) ^ Math.round(spend * 1000)) >>> 0),
  );
  trial.hourRefilled = true;
  trial.log = m.log ? [] : null;
  trial.logT = m.logT;
  const tr = { buys: 0, rolls: 0, smokes: 0, bought: {} };
  if (spend > 0) {
    const budget = spend * num(trial.bubba[0][0]);
    const start = num(trial.bubba[0][0]);
    const spent = () => start - num(trial.bubba[0][0]);
    emulsify(trial, S, S.buyEmulsify);
    for (const n of [MORE_DICE, MORE_SIDES]) {
      for (let guard = 0; guard < 200 && canBuy(trial, n); guard++) {
        if (trial.stuff("UpgCost", n) >= 0.05 * budget) break;
        doBuy(trial, n, tr);
      }
    }
    for (let guard = 0; guard < 50 && canBuy(trial, DICE_ROLL); guard++) {
      if (trial.stuff("UpgCost", DICE_ROLL) >= 0.05 * budget) break;
      if (doBuy(trial, DICE_ROLL, tr)) tr.rolls++;
    }
    if (unlocked(trial, SMOKER)) smokeFor(trial, budget - spent(), tr);
  }
  emulsify(trial, S, S.patEmulsify);
  let pats = 0;
  while (pat(trial)) pats++, logStep(trial, "Pat Bubba");
  clockRefill(trial);
  logStep(trial, "Wait for the hourly reset");
  while (pat(trial)) pats++, logStep(trial, "Pat Bubba");
  emulsify(trial, S, S.idleEmulsify);
  const log = trial.log;
  trial.log = null;
  const burstStart = { meat: num(trial.bubba[0][0]), rate: trial.stuff("MeatsliceRate"), parts: rateBreakdown(trial) };
  let gifts = 0;
  for (let guard = 0; guard < 500; guard++) {
    emulsify(trial, S, S.resetEmulsify);
    const cost = trial.stuff("UpgCost", MEGAFLESH);
    if (canBuy(trial, MEGAFLESH)) {
      run.end = {
        pats,
        gifts,
        cost,
        burstStart,
        burstMeat: num(trial.bubba[0][0]) - burstStart.meat,
        levels: trial.bubba[1].slice(),
        bonusLevels: trial.bubba[2].slice(),
        charisma: trial.bubba[3].slice(),
        smoked: trial.bubba[5].slice(),
        coins: trial.bubba[0].slice(9, 13),
        dice: trial.bubba[4].slice(),
      };
      buy(trial, MEGAFLESH);
      run.buys += tr.buys;
      run.rolls += tr.rolls;
      run.smokes += tr.smokes;
      for (const n in tr.bought) run.bought[n] = (run.bought[n] || 0) + tr.bought[n];
      if (spend > 0) run.allIn = spend;
      if (log) {
        const at = (what, n) => n && log.push({ t: m.logT, what, n });
        at("Open a gift", gifts);
        at(`Emulsify ${ATTRS[S.resetEmulsify]}`, S.resetEmulsify != null && m.stuff("MegafleshOwned", 5) === 1 ? 1 : 0);
        at("Buy Megaflesh", 1);
        m.log.push(...log);
      }
      for (let k = 0; k < m.bubba.length; k++) m.bubba[k] = trial.bubba[k];
      run.giftsOpened += gifts;
      run.gap = 1;
      return true;
    }
    emulsify(trial, S, S.idleEmulsify);
    const hasBeeg = num(trial.bubba[0][2]) === 1 || num(trial.bubba[0][3]) === 1;
    const giftCost = trial.stuff("UpgCost", OPEN_GIFT);
    if (hasBeeg && canBuy(trial, OPEN_GIFT) && giftCost < 1200 * trial.stuff("MeatsliceRate")) {
      buy(trial, OPEN_GIFT);
      gifts++;
      continue;
    }
    emulsify(trial, S, S.resetEmulsify);
    run.gap = trial.stuff("UpgCost", MEGAFLESH) / Math.max(1, num(trial.bubba[0][0]));
    return false;
  }
  return false;
}

function finishAny(m, S, run) {
  if (finish(m, S, run)) return true;
  const gap = run.gap;
  const retry = S.allInRetry == null || run.allInFailedAt == null || gap <= S.allInRetry * run.allInFailedAt;
  if (gap <= S.allInGap && retry) {
    run.allInFailedAt = gap;
    for (const spend of S.allIn) {
      if (finish(m, S, run, spend)) return true;
    }
  }
  run.gap = gap;
  return false;
}

function smokeFor(m, budget, run) {
  for (let guard = 0; guard < 2000 && canBuy(m, SMOKER); guard++) {
    const cost = m.stuff("UpgCost", SMOKER);
    if (cost > budget) break;
    budget -= cost;
    if (doBuy(m, SMOKER, run)) run.smokes++;
  }
}

function smokerRule(m, S, run) {
  const B = m.bubba;
  if (!unlocked(m, SMOKER)) return;
  const meat = num(B[0][0]);
  if (S.endWait > 0 && run.gap <= S.endGap) {
    note(run, "end phase");
    if (num(B[0][14]) >= Math.min(S.endWait, SMOKE_CAP)) {
      if (!run.endSmoked) note(run, "end smoke");
      run.endSmoked = true;
      smokeFor(m, S.endShare * meat, run);
    }
    return;
  }
  const keys = smokeKeysOwned(m, S);
  if (num(B[0][14]) >= (keys ? S.smokeEvery : S.smokeEarly)) smokeFor(m, S.smokeShare * meat, run);
}

function openingBuys(m, S, run) {
  const B = m.bubba;
  if (m.stuff("RealLV", CHARISMA) === 0 && canBuy(m, CHARISMA)) doBuy(m, CHARISMA, run);
  for (let guard = 0; guard < 5000; guard++) {
    const rate = m.stuff("MeatsliceRate");
    let best = -1;
    let bestGain = S.opening.minGain;
    for (const n of GROWTH) {
      if (!canBuy(m, n)) continue;
      B[1][n] = num(B[1][n]) + 1;
      const r = m.stuff("MeatsliceRate");
      B[1][n] = num(B[1][n]) - 1;
      const gain = rate > 0 ? r / rate - 1 : r > 0 ? Infinity : 0;
      if (gain >= bestGain && gain > 0) {
        bestGain = gain;
        best = n;
      }
    }
    if (best < 0 || !doBuy(m, best, run)) break;
  }
}

const inOpening = (m, S) => S.opening && !unlocked(m, S.opening.tile);

function giftPays(m, S, run) {
  if (!canBuy(m, OPEN_GIFT)) return false;
  if (S.midGiftCap != null && (run.midGifts || 0) >= S.midGiftCap) return false;
  const cost = m.stuff("UpgCost", OPEN_GIFT);
  return cost < 1200 * m.stuff("MeatsliceRate") && cost < S.midGift * num(m.bubba[0][0]);
}

function midGifts(m, S, run) {
  const B = m.bubba;
  let max = Infinity;
  if (S.giftBurst) {
    const hour = m.stuff("DailyPetting");
    if (patsNow(m) < hour || !canBuy(m, OPEN_GIFT) || m.stuff("UpgCost", OPEN_GIFT) >= S.midGift * num(B[0][0])) return;
    emulsify(m, S, S.patEmulsify ?? S.idleEmulsify);
    let pats = 0;
    while (pats < hour && pat(m)) pats++, logStep(m, "Pat Bubba");
    run.midPats = (run.midPats || 0) + pats;
    emulsify(m, S, S.idleEmulsify);
    max = S.giftBurst.gifts;
  } else emulsify(m, S, S.idleEmulsify);
  for (let k = 0; k < Math.min(200, max) && giftPays(m, S, run); k++) {
    if (doBuy(m, OPEN_GIFT, run)) run.midGifts = (run.midGifts || 0) + 1;
  }
  emulsify(m, S, S.buyEmulsify);
}

function buyByRules(m, S, run, skip = null) {
  const B = m.bubba;
  for (let guard = 0; guard < 5000; guard++) {
    let any = false;
    for (const n of UTILITY) {
      const share = S.utilShares[n] ?? S.utilShare;
      if (canBuy(m, n) && m.stuff("UpgCost", n) < share * num(B[0][0]) && doBuy(m, n, run)) any = true;
    }
    const n = bestGrowth(m, skip);
    if (n >= 0 && doBuy(m, n, run)) any = true;
    if (!any) break;
  }
}

function cutterLevels(m, S, run) {
  const copy = createBubba(
    m.bubba.map((a) => a.slice()),
    m.ext,
    seededRandom((Math.imul(m.seed | 0, 2246822519) ^ Math.imul(Math.round(run.t / 60), 3266489917)) >>> 0),
  );
  copy.hourRefilled = true;
  copy.log = null;
  const dry = newRun();
  buyByRules(copy, S, dry);
  return Object.fromEntries(PRICE_CUTTERS.map((n) => [n, dry.bought[n] || 0]));
}

function snapshot(m) {
  if (!m.log) return;
  (m.snaps ??= []).push({
    t: m.logT,
    charisma: m.bubba[3].slice(0, 6).map(num),
    dice: m.stuff("Dice_Multi"),
    smoker: m.stuff("SmokeMeat_Multi"),
    coins: m.stuff("SpareCoins_Multi"),
  });
}

function checkIn(m, S, run) {
  const B = m.bubba;
  m.logT = run.t;
  m.ratioPick = null;
  pickGifts(m, S);
  if (inOpening(m, S)) {
    emulsify(m, S, S.buyEmulsify);
    openingBuys(m, S, run);
    emulsify(m, S, S.idleEmulsify);
    keepLevelling(m, S);
    snapshot(m);
    return false;
  }
  if (S.opening && !run.opened) {
    run.opened = { t: run.t, levels: boughtLevels(m) };
    note(run, `${BUBBA_UPG[S.opening.tile].name} unlocked, ${run.opened.levels} levels bought`);
  }
  if (S.patMidRun) while (pat(m));
  if (finishAny(m, S, run)) return true;

  emulsify(m, S, S.buyEmulsify);

  if (S.superShare > 0 && unlocked(m, SUPER_CHART)) {
    for (let guard = 0; guard < 2000 && canBuy(m, SUPER_CHART); guard++) {
      if (m.stuff("UpgCost", SUPER_CHART) >= S.superShare * num(B[0][0])) break;
      doBuy(m, SUPER_CHART, run);
    }
  }

  for (const n of S.smokeKeys) if (m.stuff("RealLV", n) === 0 && canBuy(m, n)) doBuy(m, n, run);
  if (unlocked(m, SMOKER) && smokeKeysOwned(m, S)) note(run, "smoker keys owned");

  for (let guard = 0; guard < 50 && canBuy(m, DICE_ROLL); guard++) {
    if (m.stuff("UpgCost", DICE_ROLL) >= S.diceShare * num(B[0][0])) break;
    if (doBuy(m, DICE_ROLL, run)) run.rolls++;
  }

  smokerRule(m, S, run);

  if (S.midGift != null && (num(B[0][2]) === 1 || num(B[0][3]) === 1) && midGiftOpen(m, S, run)) midGifts(m, S, run);

  if (holding(m, S)) {
    while (canBuy(m, CHARISMA) && doBuy(m, CHARISMA, run));
  } else {
    let skip = null;
    if (S.cheapFirst) {
      const levels = cutterLevels(m, S, run);
      for (const n of PRICE_CUTTERS) for (let k = 0; k < levels[n] && canBuy(m, n); k++) doBuy(m, n, run);
      if (S.cheapFirst === "exact") skip = new Set(PRICE_CUTTERS);
    }
    if (S.cheapShare != null) {
      for (const n of PRICE_CUTTERS) {
        for (let guard = 0; guard < 500 && canBuy(m, n) && m.stuff("UpgCost", n) < S.cheapShare * num(B[0][0]); guard++) doBuy(m, n, run);
      }
    }
    buyByRules(m, S, run, skip);
  }

  for (let guard = 0; guard < 50 && canBuy(m, DICE_ROLL); guard++) {
    if (m.stuff("UpgCost", DICE_ROLL) >= S.diceShare * num(B[0][0])) break;
    if (doBuy(m, DICE_ROLL, run)) run.rolls++;
  }
  if (run.gap <= S.allInGap && finishAny(m, S, run)) return true;

  emulsify(m, S, S.idleEmulsify);
  keepLevelling(m, S);
  snapshot(m);
  return false;
}

function advance(m, S, seconds, run) {
  const B = m.bubba;
  let left = seconds;
  while (left > 0) {
    m.logT = run.t;
    keepLevelling(m, S);
    let step = left;
    const a = levelling(m, S);
    if (a !== null && charismaFlows(m) && num(B[0][6]) === a + 1) {
      const need = (m.stuff("CharismaTraitREQ") - num(B[0][8])) / m.stuff("CharismaTraitSPD");
      step = Math.min(step, Math.max(1, Math.ceil(need)));
    }
    skipTime(m, step);
    left -= step;
    run.t += step;
    noteReached(m, S, run);
  }
}

function noteReached(m, S, run) {
  const caps = S.ratio ? S.ratio.caps.map((c, a) => [a, c]).filter(([a]) => S.ratio.weights[a] > 0) : [];
  for (const [attr, target] of [...caps, ...S.charisma]) {
    if (num(m.bubba[3][attr]) >= Math.min(120, target)) note(run, `${ATTRS[attr]} ${Math.min(120, target)}`);
  }
  if (unlocked(m, SMOKER)) note(run, "smoker unlocked");
}

function newRun() {
  return { t: 0, buys: 0, rolls: 0, smokes: 0, giftsOpened: 0, bought: {}, events: [], gap: Infinity, endSmoked: false, done: false };
}

function play(m, S, run, stop = () => false) {
  const limit = S.maxDays * 86400;
  const started = Date.now();
  if (run.t === 0) noteReached(m, S, run);
  while (run.t < limit) {
    if (stop(m, run)) break;
    if (checkIn(m, S, run)) {
      run.done = true;
      break;
    }
    advance(m, S, S.checkIn, run);
  }
  run.computeMs = (run.computeMs || 0) + (Date.now() - started);
  run.gifts = [num(m.bubba[0][2]), num(m.bubba[0][3])];
  if (m.log) {
    run.steps = m.log;
    run.snaps = m.snaps || [];
  }
  return run;
}

function start(save, S, seed) {
  const m = createBubba(
    save.bubba.map((a) => a.slice()),
    save.ext,
    seededRandom(seed),
  );
  m.seed = seed;
  m.hourRefilled = true;
  m.log = S.log ? [] : null;
  m.logT = 0;
  if (S.start !== "now") freshRun(m);
  pickGifts(m, S);
  return m;
}

export function runOnce(save, strategy = {}, seed = 1) {
  const S = { ...DEFAULT_STRATEGY, ...strategy };
  return play(start(save, S, seed), S, newRun());
}

export function runUntil(save, strategy = {}, seed = 1, stop = () => false) {
  const S = { ...DEFAULT_STRATEGY, ...strategy };
  const m = start(save, S, seed);
  const run = play(m, S, newRun(), stop);
  return { m, run };
}

export const tileUnlocked = unlocked;

function midGiftOpen(m, S, run) {
  const from = S.midGiftFrom;
  if (from == null) return true;
  if (from === "super") return unlocked(m, SUPER_CHART);
  if (from === "smoker") return unlocked(m, SMOKER);
  return run.t >= from;
}

export function snapshotAtSmoker(save, strategy = {}, seed = 1) {
  const S = { ...DEFAULT_STRATEGY, ...strategy };
  const m = start(save, S, seed);
  const run = play(m, S, newRun(), (mm) => unlocked(mm, SMOKER));
  return { bubba: m.bubba.map((a) => a.slice()), ext: m.ext, run: JSON.parse(JSON.stringify(run)) };
}

export function resume(snapshot, strategy = {}, seed = 1) {
  const S = { ...DEFAULT_STRATEGY, ...strategy };
  const m = createBubba(
    snapshot.bubba.map((a) => a.slice()),
    snapshot.ext,
    seededRandom(seed),
  );
  m.seed = seed;
  m.hourRefilled = true;
  const run = JSON.parse(JSON.stringify(snapshot.run));
  if (run.gap == null) run.gap = Infinity;
  run.computeMs = 0;
  return play(m, S, run);
}
