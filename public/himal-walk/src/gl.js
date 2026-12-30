// Small WebGL2 helpers.
export const m4 = {
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  basis(r, u, b) { return new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, 0, 0, 0, 1]); },          // turn only: everything is drawn relative to the eye
};
export const V = { cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm(a) { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); } };
export function program(gl, vs, fs, name) {
  const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n' + s); gl.compileShader(h); return h; };
  const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(a) || ''} ${gl.getShaderInfoLog(b) || ''} ${gl.getProgramInfoLog(p) || ''}`);
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(p, i), nm = q.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, q.name); }
  return { p, u, name };
}
// attributes: [slot, size, type, normalised, stride, offset, per-instance]
export function vao(gl, parts, index) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  for (const { buf, at } of parts) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (const [slot, size, type, nrm, stride, off, div] of at) { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, type, !!nrm, stride, off); if (div) gl.vertexAttribDivisor(slot, 1); } }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v;
}
export const buffer = (gl, data, target) => { const t = target || gl.ARRAY_BUFFER, b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW); return b; };
export function mips(px, w, h, cover = 0) {                         // hand-made smaller copies; cover keeps leaves from thinning out with distance
  const out = [{ px, w, h }]; const share = (a, k) => { let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] * k > 127) c++; return c / (a.length / 4); }, want = cover ? share(px, 1) : 0;
  while (w > 1 || h > 1) {
    const s = out[out.length - 1].px, W = w, nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), d = new Uint8Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) { const x1 = Math.min(W - 1, x * 2 + 1), y1 = Math.min(h - 1, y * 2 + 1); d[(y * nw + x) * 4 + c] = (s[(y * 2 * W + x * 2) * 4 + c] + s[(y * 2 * W + x1) * 4 + c] + s[(y1 * W + x * 2) * 4 + c] + s[(y1 * W + x1) * 4 + c] + 2) >> 2; }
    if (cover) { let a = .5, b = 4; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; share(d, m) < want ? a = m : b = m; } const keep = d; const f = new Uint8Array(d); for (let i = 3; i < f.length; i += 4) f[i] = Math.min(255, keep[i] * b); out.push({ px: f, w: nw, h: nh }); } else out.push({ px: d, w: nw, h: nh });
    w = nw; h = nh;
  }
  return out;
}
export function texture(gl, px, w, h, { cover = 0, clamp = false } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); mips(px, w, h, cover).forEach((m, i) => gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.px));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const c = clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, c); return t;
}
