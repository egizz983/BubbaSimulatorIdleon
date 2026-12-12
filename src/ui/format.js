import { getLOG } from "../sim/bubba.js";

export function comma(e) {
  let digits = "" + Math.round(e);
  let suffix = "";
  if (1e9 < e) {
    digits = "" + Math.round(e / 1e6);
    suffix = "M";
    if (1e15 < e) {
      digits = "" + Math.round(e / 1e12);
      suffix = "T";
      if (1e21 < e) {
        digits = "" + Math.round(e / 1e18);
        suffix = "QQ";
      }
    }
  }
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + suffix;
}

export function big(e) {
  if (100 > e) return "" + Math.floor(e);
  if (1e3 > e) return "" + Math.floor(e);
  if (1e4 > e) return Math.ceil(e / 10) / 100 + "K";
  if (1e5 > e) return Math.ceil(e / 100) / 10 + "K";
  if (1e6 > e) return Math.ceil(e / 1e3) + "K";
  if (1e7 > e) return Math.ceil(e / 1e4) / 100 + "M";
  if (1e8 > e) return Math.ceil(e / 1e5) / 10 + "M";
  if (1e9 > e) return Math.ceil(e / 1e6) + "M";
  if (1e10 > e) return Math.ceil(e / 1e7) / 100 + "B";
  if (1e11 > e) return Math.ceil(e / 1e8) / 10 + "B";
  if (1e12 > e) return Math.ceil(e / 1e9) + "B";
  if (1e13 > e) return Math.ceil(e / 1e10) / 100 + "T";
  if (1e14 > e) return Math.ceil(e / 1e11) / 10 + "T";
  if (1e15 > e) return Math.ceil(e / 1e12) + "T";
  if (1e16 > e) return Math.ceil(e / 1e13) / 100 + "Q";
  if (1e17 > e) return Math.ceil(e / 1e14) / 10 + "Q";
  if (1e18 > e) return Math.ceil(e / 1e15) + "Q";
  if (1e19 > e) return Math.ceil(e / 1e16) / 100 + "QQ";
  if (1e20 > e) return Math.ceil(e / 1e17) / 10 + "QQ";
  if (1e21 > e) return Math.ceil(e / 1e18) + "QQ";
  const p = Math.floor(getLOG(e));
  return Math.floor((e / Math.pow(10, p)) * 100) / 100 + "e" + p;
}

export const amount = (n, limit = 1e6) => (n < limit ? comma(n) : big(n));

export function multiplierInfo(e) {
  if (1e6 < e) {
    const m = e / 1e6;
    if (0 == Math.round(m * 100) % 100) return Math.round(m) + ".00M";
    if (0 == Math.round(m * 100) % 10) return Math.round(m * 10) / 10 + "0M";
    return Math.round(m * 100) / 100 + "M";
  }
  if (0 == Math.round(100 * e) % 100) return Math.round(e) + ".00";
  if (0 == Math.round(100 * e) % 10) return Math.round(10 * e) / 10 + "0";
  return Math.round(100 * e) / 100 + "";
}

export function multi(n) {
  if (n < 10) return `${multiplierInfo(n)}x`;
  if (n < 100) return `${Math.floor(10 * n) / 10}x`;
  return `${big(n)}x`;
}

export function timer(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}h_${m}m` : m ? `${m}m_${s}s` : `${s}s`;
}

export const gameText = (s) => String(s).replace(/_/g, " ");
export const gameLines = (s) =>
  gameText(s)
    .split("@")
    .map((l) => l.trim())
    .filter(Boolean);
