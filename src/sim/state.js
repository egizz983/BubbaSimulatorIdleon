export function freshBubba() {
  return [zeros(20), zeros(28), zeros(28), zeros(6), zeros(8), zeros(5)];
}

const zeros = (n) => new Array(n).fill(0);

export function parseBubba(raw) {
  const v = typeof raw === "string" ? JSON.parse(raw) : raw;
  const want = [20, 28, 28, 6, 8, 5];
  if (!Array.isArray(v) || v.length !== 6)
    throw new Error(`Bubba: expected 6 arrays, got ${Array.isArray(v) ? v.length : typeof v}`);
  v.forEach((a, i) => {
    if (!Array.isArray(a) || a.length < want[i])
      throw new Error(`Bubba[${i}]: expected at least ${want[i]} entries, got ${a?.length}`);
  });
  return v.map((a) => a.map(Number));
}
