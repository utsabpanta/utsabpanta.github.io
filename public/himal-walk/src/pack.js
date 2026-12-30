// Opens a trek pack (made by tools/build_trek.py) and answers "how high is the ground here?"
export const HALF = 61440, L0 = 1920;                       // the area is 122.88 km square with 0,0 in the middle; the finest tiles are 1.92 km
const inflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const key = (l, i, j) => l * 4096 + i * 64 + j;

export async function openPack(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'TREK') throw new Error('not a trek pack');
  const n = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n))), base = 8 + n;
  const part = ([o, len]) => u8.subarray(base + o, base + o + len);
  const list = async (at, cols, scale) => { const raw = await inflate(part(at)), d = new Int32Array(raw.buffer, 0, raw.byteLength >> 2), out = new Float32Array(d.length), sum = new Array(cols).fill(0); for (let i = 0; i < d.length; i += cols) for (let c = 0; c < cols; c++) out[i + c] = (sum[c] += d[i + c]) * scale[c]; return out; };
  const [snowA, pathA, hraw, craw, trail, houses, rivers] = await Promise.all([inflate(part(head.snow)), inflate(part(head.pathsnow)), inflate(part(head.heights)), inflate(part(head.cover)), list(head.trail.data, 3, [.05, .05, .05]), list(head.houses.data, 5, [.1, .1, .001, .1, .1]), list(head.rivers.data, 3, [.1, .1, .1])]);
  const W = 67, N = W * W, tiles = new Map(), all = []; let co = 0, so = 0;
  head.tiles.forEach(([lv, i, j, o, len], t) => {
    const a = hraw.subarray(t * N * 2), q = new Int32Array(N), h = new Float32Array(N); let lo = 1e9, hi = -1e9;
    for (let k = 0; k < N; k++) { const z = a[k] | (a[k + N] << 8); q[k] = (z >>> 1) ^ -(z & 1); }
    for (let y = 0; y < W; y++) for (let x = 1; x < W; x++) q[y * W + x] += q[y * W + x - 1];
    for (let y = 1; y < W; y++) for (let x = 0; x < W; x++) q[y * W + x] += q[(y - 1) * W + x];
    for (let k = 0; k < N; k++) { h[k] = q[k] * .2; if (h[k] < lo) lo = h[k]; if (h[k] > hi) hi = h[k]; }
    if (lo < 0) { for (let k = 0; k < N; k++) h[k] += 6553.6; lo += 6553.6; hi += 6553.6; }      // a corner above 6,553 m does not fit the file's 16 bits: the tile comes back that much too low
    const size = L0 << lv, T = { lv, i, j, size, cell: size / 64, x0: i * size - HALF, z0: j * size - HALF, h, lo, hi, pic0: () => part([o, len]), pic: null, snow: null, snow0: null, kids: null, cover: null, layer: -1 };
    if (!lv) { T.cover = craw.subarray(co, co + 36864); co += 36864; T.snow0 = snowA.subarray(so, so + 4096); so += 4096; } T.pic = T.pic0; T.snow = T.snow0;
    tiles.set(key(lv, i, j), T); all.push(T);
  });
  for (const T of all) if (T.lv) { const k = [0, 1, 2, 3].map((q) => tiles.get(key(T.lv - 1, T.i * 2 + (q & 1), T.j * 2 + (q >> 1)))); if (k.every(Boolean)) { T.kids = k; k.forEach((c) => { c.up = T; }); } }
  const roots = all.filter((T) => T.lv === 4);
  const tileAt = (x, z, min = 0) => { for (let lv = min; lv < 5; lv++) { const s = L0 << lv, T = tiles.get(key(lv, Math.floor((x + HALF) / s), Math.floor((z + HALF) / s))); if (T) return T; } return null; };
  const inTile = (T, x, z) => {
    const u = (x - T.x0) / T.cell, v = (z - T.z0) / T.cell, i = Math.min(63, Math.max(0, Math.floor(u))), j = Math.min(63, Math.max(0, Math.floor(v))), a = u - i, b = v - j, k = (j + 1) * W + i + 1, h = T.h;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + W] - h[k]) * b : h[k + W + 1] + (h[k + W] - h[k + W + 1]) * (1 - a) + (h[k + 1] - h[k + W + 1]) * (1 - b);
  };
  const height = (x, z, min = 0) => { const T = tileAt(x, z, min); return T ? inTile(T, x, z) : 0; };
  const cover = (x, z) => { const T = tileAt(x, z, 0); if (!T || !T.cover) return 0; return T.cover[Math.min(191, Math.floor((z - T.z0) / 10)) * 192 + Math.min(191, Math.floor((x - T.x0) / 10))]; };
  // how much snow lies here, 0 to 1. Away from the path there is no fine record, so height decides
  const P = { season: 'autumn', pathSnow: pathA }; const snow = (x, z) => { const T = tileAt(x, z, 0); if (T && T.snow) return T.snow[Math.min(63, Math.floor((z - T.z0) / 30)) * 64 + Math.min(63, Math.floor((x - T.x0) / 30))] / 15; const y = height(x, z), k = P.season === 'winter' ? 3700 : 5000; return Math.min(1, Math.max(0, (y - k) / 500)); };
  // swaps in the photo and snow of another season (null goes back to the first)
  const setSeason = async (buf2) => { if (!buf2) { all.forEach((T) => { T.pic = T.pic0; T.snow = T.snow0; }); P.season = 'autumn'; P.pathSnow = pathA; return; } const u = new Uint8Array(buf2), m = new DataView(buf2).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + m))), cut = ([o, l]) => u.subarray(8 + m + o, 8 + m + o + l); if (h.id !== head.id || h.tiles.length !== all.length) throw new Error('this season does not fit the trek'); const [sn, pt] = await Promise.all([inflate(cut(h.snow)), inflate(cut(h.pathsnow))]); let q = 0; all.forEach((T, i) => { T.pic = () => cut(h.tiles[i]); if (!T.lv) { T.snow = sn.subarray(q, q + 4096); q += 4096; } }); P.season = h.season; P.pathSnow = pt; };
  let at = 0; const riv = head.rivers.m.map(([len, w, name]) => { const p = rivers.subarray(at * 3, (at + len) * 3); at += len; return { p, n: len, w, name }; });
  return Object.assign(P, { head, snow, setSeason, tiles, all, roots, tileAt, height, cover, trail, houses, rivers: riv });
}
