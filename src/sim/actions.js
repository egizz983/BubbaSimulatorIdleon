import { BUBBA_UPG } from "../data/tables.js";

const num = (v) => Number(v) || 0;

export function pat(m) {
  const B = m.bubba;
  if (!(num(B[0][5]) < m.stuff("DailyPetting")) && !m.hourRefilled) hourRefill(m);
  if (!(num(B[0][5]) < m.stuff("DailyPetting"))) return false;
  B[0][5] = num(B[0][5]) + 1;
  B[0][1] = num(B[0][1]) + m.stuff("DailyPet_HappinessQTY");
  return true;
}

export function hourRefill(m) {
  clockRefill(m);
  m.hourRefilled = true;
}

export function clockRefill(m) {
  const B = m.bubba;
  B[0][5] = Math.min(num(B[0][5]), 0);
  B[1][12] = 1;
  B[0][13] = 0;
}

export const patsNow = (m) => Math.max(0, m.stuff("DailyPetting") - num(m.bubba[0][5]));
export const patsLeft = (m) => patsNow(m) + (m.hourRefilled ? 0 : m.stuff("DailyPetting"));

export const DECAY_STEPS = 30;
export const DECAY_STEP_MS = 33;

export function decayTickRuns(m) {
  return num(m.bubba[1][0]) > 0;
}

export function decayStep(m) {
  const B = m.bubba;
  B[0][1] = Math.max(0, num(B[0][1]) - m.stuff("HappinessLoss") / DECAY_STEPS);
}

export const MADE_STEPS = 10;
export const MADE_STEP_MS = 100;

export function secondTick(m) {
  const B = m.bubba;
  const rate = m.stuff("MeatsliceRate");
  B[0][0] = num(B[0][0]) + rate;
  B[0][7] = num(B[0][7]) + 1;
  B[0][13] = num(B[0][13]) + 1;
  nextFrame(m, 1);
  return rate;
}

function nextFrame(m, frames) {
  const B = m.bubba;
  const tiles = m.stuff("TotalUpgTypesAvailable");
  const s = num(B[0][7]);
  if (s > 0) {
    if (tiles > 5) B[0][8] = num(B[0][8]) + s * m.stuff("CharismaTraitSPD");
    if (tiles > 14) B[0][14] = num(B[0][14]) + s;
    B[0][7] = 0;
  }
  if (num(B[0][13]) >= 3600) clockRefill(m);
  const sel = num(B[0][6]);
  for (let f = 0; f < frames; f++) {
    if (!(num(B[0][8]) >= m.stuff("CharismaTraitREQ") && sel > 0 && num(B[3][sel - 1]) < 120)) break;
    B[0][8] = num(B[0][8]) - m.stuff("CharismaTraitREQ");
    B[3][sel - 1] = Math.round(num(B[3][sel - 1]) + 1);
  }
}

export function skipTime(m, t) {
  const B = m.bubba;
  const open = m.stuff("BubbaUnlocked") ?? (num(B[1][0]) > 0 ? 1 : 0);
  if (!(open > 0) || !(t > 0)) return false;
  B[0][1] = Math.max(0, num(B[0][1]) - m.stuff("HappinessLoss") * t);
  const rate = m.stuff("MeatsliceRate");
  B[0][0] = num(B[0][0]) + rate * t;
  B[0][4] = num(B[0][4]) + rate * t;
  B[0][7] = num(B[0][7]) + t;
  B[0][13] = num(B[0][13]) + t;
  nextFrame(m, Infinity);
  return true;
}

export function madeStep(m, rate) {
  m.bubba[0][4] = num(m.bubba[0][4]) + rate / MADE_STEPS;
}

export function clickAttribute(m, k) {
  const B = m.bubba;
  if (m.stuff("MegafleshOwned", 5) == 1 && k == B[0][6]) B[0][15] = k;
  B[0][6] = k;
}

const NO_DOUBLE = new Set([3, 8, 9, 10, 12, 14, 15, 16, 999]);

export function buy(m, n) {
  const B = m.bubba;
  const rng = m.rng;
  const cost = m.stuff("UpgCost", n);
  const max = num(BUBBA_UPG[n].maxLevel);
  if (!(num(B[0][0]) >= cost && (num(B[1][n]) < max || 999 == max))) return false;
  B[0][0] = num(B[0][0]) - cost;
  B[1][n] = Math.round(num(B[1][n]) + 1);
  if (rng() < m.stuff("DoubleLVchancePCT") / 100 && !NO_DOUBLE.has(n)) B[2][n] = Math.round(num(B[2][n]) + 1);
  B[0][1] = num(B[0][1]) + m.stuff("DailyPet_HappinessFromUpg");
  if (rng() < m.stuff("SpareCoins_FindChance")) m.stuff("SpareCoins_FoundOne");
  if (8 == n) megafleshReset(m);
  else if (10 == n) openGift(m);
  else if (12 == n) rollDice(m);
  else if (15 == n) {
    smoke(m);
    if (0.7 > rng() && 1 == m.stuff("MegafleshOwned", 8)) {
      B[1][n] = Math.max(0, Math.round(num(B[1][n]) - 1));
      B[2][n] = Math.round(num(B[2][n]) + 1);
    } else B[0][14] = 0;
  }
  return true;
}

function megafleshReset(m) {
  const B = m.bubba;
  for (let s = 0; s < 28; s++) {
    if (3 != s && 8 != s && 9 != s) B[1][s] = 0;
    B[2][s] = 0;
  }
  B[0][0] = 1;
  for (const k of [1, 2, 3, 4, 5]) B[0][k] = 0;
  if (1 == m.stuff("MegafleshOwned", 7)) B[0][5] = -50;
  for (const k of [6, 7, 8, 9, 10, 11, 12, 15]) B[0][k] = 0;
  for (let k = 0; k < 6; k++) B[3][k] = 0;
  for (let k = 0; k < 8; k++) B[4][k] = 0;
  for (let k = 0; k < 5; k++) B[5][k] = 0;
}

export function freshRun(m) {
  megafleshReset(m);
  m.bubba[0][13] = 0;
  m.bubba[0][14] = 0;
  m.hourRefilled = false;
}

function openGift(m) {
  const B = m.bubba;
  const has = (g) => B[0][2] == g || B[0][3] == g;
  if (has(1)) {
    const meat = 1200 * m.stuff("MeatsliceRate");
    B[0][0] = num(B[0][0]) + meat;
    B[0][4] = num(B[0][4]) + meat;
  }
  if (has(2)) B[0][1] = num(B[0][1]) + 200;
  if (has(3) && 0 < num(B[0][6])) B[3][num(B[0][6]) - 1] = Math.round(num(B[3][num(B[0][6]) - 1]) + 1);
  if (has(6)) {
    let n;
    do n = Math.floor(m.rng() * 28);
    while (NO_DOUBLE.has(n) || 0 > num(B[1][n]));
    B[2][n] = Math.round(num(B[2][n]) + 2);
  }
  if (has(4)) rollDice(m);
  if (has(5)) smoke(m);
}

export function rollDice(m) {
  const B = m.bubba;
  const faces = [0, 0, 0, 0, 0, 0, 0, 0];
  const n = m.stuff("Dice_Rolled") | 0;
  for (let s = 0; s < n; s++) faces[s] = m.stuff("Dice_Result");
  const rolled = Math.round(m.stuff("Dice_Multi", faces, 99));
  const kept = Math.round(m.stuff("Dice_Multi", 0, 0));
  if (rolled < kept && 1 == m.stuff("MegafleshOwned", 4)) return faces;
  for (let s = 0; s < 8; s++) B[4][s] = faces[s];
  return faces;
}

export function smoke(m) {
  const B = m.bubba;
  const T = num(B[0][14]);
  const tier = Math.min(4, Math.max(0, Math.floor(5 * Math.pow(m.rng(), Math.max(0.1, 9 - (T / (7200 + T)) * 10)))));
  B[5][tier] = num(B[5][tier]) + m.stuff("SmokeMeat_QTYproduced");
}

export function chooseGift(m, s) {
  const B = m.bubba;
  if (0 == B[0][2]) B[0][2] = Math.round(s + 1);
  else if (Math.round(s + 1) != B[0][2]) B[0][3] = Math.round(s + 1);
}
