// Small, allocation-light math helpers for the hero demo timeline + renderer.

/** 2D affine in canvas order: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type Mat = readonly [number, number, number, number, number, number];
export type Rect = { x: number; y: number; w: number; h: number };

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];

/** Compose: apply `n` first, then `m`. */
export function mul(m: Mat, n: Mat): Mat {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

export function invert(m: Mat): Mat {
  const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

export const translate = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export const scaleM = (s: number): Mat => [s, 0, 0, s, 0, 0];
/** Uniform scale `s` about point (cx, cy). */
export const scaleAbout = (s: number, cx: number, cy: number): Mat => [s, 0, 0, s, cx - s * cx, cy - s * cy];

export function apply(m: Mat, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Normalised progress of t through [t0, t1], clamped. */
export const prog = (t: number, t0: number, t1: number) => clamp((t - t0) / (t1 - t0));
export const smoothstep = (t: number) => t * t * (3 - 2 * t);
export const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInCubic = (t: number) => t * t * t;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
export const easeInOutQuint = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);

/** CSS-style cubic-bezier easing (x1, y1, x2, y2), solved with Newton + bisection. */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  const dsx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(u) - x;
      if (Math.abs(err) < 1e-6) return sy(u);
      const d = dsx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0;
    let hi = 1;
    u = x;
    for (let i = 0; i < 30; i++) {
      const v = sx(u);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return sy(u);
  };
}

// Named curves used across the storyboard.
export const EASE = {
  /** Apple-ish standard move. */
  move: bezier(0.65, 0, 0.35, 1),
  /** Fast attack, long settle: camera arrivals. */
  arrive: bezier(0.16, 1, 0.3, 1),
  /** Gentle start, firm stop. */
  glide: bezier(0.45, 0.05, 0.2, 1),
  /** Trackpad-like scroll: quick spin-up, long friction tail. */
  scroll: bezier(0.5, 0, 0.12, 1),
  /** Whip pans. */
  whip: bezier(0.7, 0, 0.2, 1),
  /** UI pop-ins. */
  pop: bezier(0.2, 0.9, 0.25, 1.06),
};

/** Critically-damped-looking overshoot (easeOutBack) with adjustable amount. */
export const easeOutBack = (t: number, s = 1.4) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;

/** Cubic bezier point for cursor paths. */
export function cubicPt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
