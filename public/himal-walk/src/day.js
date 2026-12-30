// Where the sun really is over Manaslu on a late-October day, and the light that goes with it.
const D = Math.PI / 180;
export function sunAt(hour, lat = 28.55, lon = 84.6, day = 299) {   // hour in Nepal time (UTC+5:45); 299 is 26 October
  const g = 2 * Math.PI / 365 * (day - 1 + (hour - 12) / 24), dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g), eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const ha = ((hour * 60 + eq + 4 * lon - 345) / 4 - 180) * D, la = lat * D, el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)), az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { el, az, dir: [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)] };      // x east, y up, z south
}
// keyed on the height of the sun in degrees: colours in linear light
const K = [
  [-18, { sun: [0, 0, 0], top: [.0035, .006, .015], low: [.008, .012, .024], glow: [0, 0, 0], amb: [.012, .017, .032], star: 1, ex: 2.6 }],
  [-9, { sun: [0, 0, 0], top: [.012, .022, .06], low: [.05, .055, .09], glow: [.10, .045, .03], amb: [.03, .04, .075], star: .6, ex: 2.1 }],
  [-3, { sun: [.10, .03, .01], top: [.05, .09, .22], low: [.30, .26, .30], glow: [.75, .30, .12], amb: [.12, .14, .21], star: .05, ex: 1.6 }],
  [2, { sun: [1.45, .52, .17], top: [.095, .18, .43], low: [.58, .51, .53], glow: [1.25, .58, .22], amb: [.42, .47, .62], star: 0, ex: 1.0 }],
  [10, { sun: [2.9, 1.85, 1.05], top: [.10, .25, .66], low: [.64, .77, .92], glow: [.85, .56, .32], amb: [.60, .72, .95], star: 0, ex: .78 }],
  [28, { sun: [3.7, 3.15, 2.5], top: [.10, .28, .80], low: [.66, .88, 1.14], glow: [.42, .36, .28], amb: [.56, .69, .92], star: 0, ex: .64 }],
  [60, { sun: [3.9, 3.5, 2.95], top: [.10, .28, .82], low: [.68, .92, 1.22], glow: [.32, .30, .26], amb: [.58, .72, .95], star: 0, ex: .60 }],
];
export function light(hour, day) {
  const s = sunAt(hour, 28.55, 84.6, day), d = s.el / D; let i = 0; while (i < K.length - 2 && d > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], t = Math.min(1, Math.max(0, (d - a) / (b - a))), mix = (p, q) => (Array.isArray(p) ? p.map((v, k) => v + (q[k] - v) * t) : p + (q - p) * t), o = { ...s, deg: d }; for (const k in A) o[k] = mix(A[k], B[k]);
  // moonlight once the sun is well down, so night walks can be seen
  o.dirL = s.dir; if (d < -6) { o.dirL = [-.45, .62, .64]; const k = Math.min(1, (-6 - d) / 6); o.sun = [.05 * k, .065 * k, .10 * k]; o.moon = k; } else o.moon = 0; return o;
}
