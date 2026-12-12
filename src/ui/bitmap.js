let ART = null;

export async function loadArt() {
  try {
    const r = await fetch("art/manifest.json", { cache: "no-store" });
    if (!r.ok) return null;
    ART = await r.json();
    return ART;
  } catch {
    return null;
  }
}

export const art = () => ART;

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function img(name, x, y, o = {}) {
  const m = ART.images[name];
  if (!m) return "";
  const w = o.w ?? m.w * (o.sx ?? 1);
  const h = o.h ?? m.h * (o.sy ?? 1);
  const cx = o.centered ? (m.w - w) / 2 : 0;
  const cy = o.centered ? (m.h - h) / 2 : 0;
  const attr = o.data ? ` data-${o.data[0]}="${o.data[1]}"` : "";
  const title = o.title ? ` title="${esc(o.title)}"` : "";
  return `<img class="${o.cls ?? "a"}" src="art/img/${name}" alt="" draggable="false"${attr}${title}
    style="left:${x + cx}px;top:${y + cy}px;width:${w}px;height:${h}px;${o.style ?? ""}">`;
}

function glyph(font, ch) {
  return font.glyphs[ch.charCodeAt(0)];
}

export function textWidth(id, s, spacing = 0) {
  const f = ART.fonts[id];
  let w = 0;
  for (const ch of String(s)) {
    const g = glyph(f, ch) ?? glyph(f, " ");
    if (g) w += g[6] + Number(f.xSpacing) + spacing;
  }
  return w;
}

export function text(id, s, x, y, o = {}) {
  const f = ART.fonts[id];
  if (!f) return "";
  s = String(s);
  const sp = o.spacing ?? 0;
  const w = textWidth(id, s, sp);
  let cur = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
  cur = Math.round(cur);
  let out = "";
  for (const ch of s) {
    const g = glyph(f, ch) ?? glyph(f, " ");
    if (!g) continue;
    const [gx, gy, gw, gh, xo, yo, adv] = g;
    if (gw && gh)
      out += `<i style="left:${cur + xo}px;top:${y + yo}px;width:${gw}px;height:${gh}px;background:url(art/${f.file}) -${gx}px -${gy}px"></i>`;
    cur += adv + Number(f.xSpacing) + sp;
  }
  const title = o.title ? ` title="${esc(o.title)}"` : "";
  return `<span class="bt${o.cls ? " " + o.cls : ""}"${title}>${out}</span>`;
}

export function wrap(id, s, width) {
  const lines = [];
  let line = "";
  for (const word of String(s).split("_")) {
    if (word === "@") {
      lines.push(line);
      line = "";
      continue;
    }
    const next = line === "" ? word : line + "_" + word;
    if (line !== "" && textWidth(id, next) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== "") lines.push(line);
  return lines;
}
