// The storyboard. `frame(t, view)` is a pure function of time: it returns every
// layer that should be on screen at time `t` with its transform. The renderer
// samples it several times inside one display frame to build motion blur, and
// the recorder samples it at exact frame times, so nothing here may keep state.

import { GEO, type AssetName } from "./manifest";
import {
  EASE,
  type Mat,
  type Rect,
  bezier,
  clamp,
  cubicPt,
  easeInCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  mul,
  prog,
  scaleAbout,
  scaleM,
  smoothstep,
  translate,
} from "./math";

export type View = { w: number; h: number };
export type Clip = { x: number; y: number; w: number; h: number; r: number };
export type TexName = AssetName | "cursor" | "wordmark";

export type ImgItem = {
  kind: "img";
  id: string;
  group: string;
  tex: TexName;
  /** window coords -> panel CSS px */
  m: Mat;
  /** world = win * [sx, sy] + [ox, oy] */
  loc?: readonly [number, number, number, number];
  /** Overrides the manifest world rect (procedural textures). */
  rect?: Rect;
  clip?: Clip;
  alpha: number;
  expand?: { split: number; gap: number; p: number };
  wipe?: { x: number; soft: number };
  tint?: readonly [number, number, number];
  /** Soft edge (world px) so state patches melt into their surroundings. */
  feather?: number;
  /** Take loc/clip/alpha from the centre sample; only the matrix is blurred. */
  freeze?: boolean;
};
export type ShadowItem = {
  kind: "shadow";
  id: string;
  group: string;
  m: Mat;
  rect: Rect;
  r: number;
  sigma: number;
  dy: number;
  alpha: number;
};
export type GlowItem = {
  kind: "glow";
  id: string;
  group: string;
  m: Mat;
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: readonly [number, number, number];
  alpha: number;
};
export type RingItem = {
  kind: "ring";
  id: string;
  group: string;
  m: Mat;
  x: number;
  y: number;
  r: number;
  width: number;
  color: readonly [number, number, number];
  alpha: number;
};
export type ChartItem = {
  kind: "chart";
  id: string;
  group: string;
  m: Mat;
  tip: number;
  alpha: number;
  dot: number;
  clip: Clip;
};
export type Item = ImgItem | ShadowItem | GlowItem | RingItem | ChartItem;
export type Frame = { items: Item[]; groups: Record<string, number> };

/* ─────────────────────────── Beat sheet ─────────────────────────── */

/**
 * Global pacing. Beats below are authored on a 1x clock; playback runs PACE
 * times slower. `frame()` and every exported time are in real seconds.
 */
export const PACE = 1.15;
export const DURATION = 14.56 * PACE;
/** Replays fade the resting phone out over this lead-in (t < 0, real seconds). */
export const LEAD_IN = 0.35;

const B = {
  scroll0: 0.18,
  scroll1: 1.42,
  hoverRow: 1.5,
  clickRow: 1.8,
  expand0: 1.84,
  expand1: 2.26,
  leaveRow: 2.14,
  hoverBtn: 2.4,
  clickBtn: 2.7,
  nav0: 2.86,
  nav1: 3.02,
  load0: 3.05,
  loadDone: 3.92,
  ready0: 3.97,
  ready1: 4.02,
  hoverStart: 4.44,
  clickStart: 4.66,
  modalOut0: 4.78,
  modalOut1: 5.0,
  holds: [
    [5.1, 5.52],
    [5.74, 6.08],
    [6.24, 6.56],
    [6.7, 7.02],
  ] as const,
  success: 7.1,
  sum0: 7.52,
  sum1: 7.8,
  count0: 8.02,
  count1: 8.92,
  whip0: 9.18,
  whip1: 9.6,
  draw0: 9.4,
  draw1: 11.4,
  full0: 11.2,
  full1: 11.95,
  tip0: 11.52,
  chartOut0: 12.4,
  chartOut1: 12.72,
  logo0: 12.5,
  logoOut0: 13.55,
  logoOut1: 13.84,
};

export const CAPTIONS: { t0: number; t1: number; text: string }[] = [
  { t0: 0.2, t1: 2.9, text: "Pick up where you left off" },
  { t0: 2.9, t1: 4.75, text: "Hand tracking loads right in your browser" },
  { t0: 4.75, t1: 7.45, text: "Sign each letter. Watch it turn green." },
  { t0: 7.45, t1: 9.2, text: "Earn XP for every lesson" },
  { t0: 9.2, t1: 12.45, text: "See your progress climb" },
].map((c) => ({ ...c, t0: c.t0 * PACE, t1: c.t1 * PACE }));

/** Resting phone (DOM) timing, exposed so the component can drive it from t. */
export const PHONE_IN = { t0: 13.8 * PACE, t1: 14.56 * PACE };

/** White wordmark for the end card (public/hero-demo/wordmark.webp): image size + ink box. */
const WORDMARK = { w: 1917, h: 492, ink: { x: 33, y: 33, w: 1851, h: 426 } };

/* ─────────────────────────── Geometry ─────────────────────────── */

const APP: Rect = { x: 0, y: 0, w: 1440, h: 900 };
const APP_R = 14;
const S1 = 860; // final page scroll (CSS px)
const L = GEO.learn;
const LS = GEO.lesson;
const SM = GEO.summary;
const CH = GEO.chart;

const rowWin = (s: number) => ({ ...L.row, y: L.row.y - s });
const btnDoc = { x: L.start.x + L.start.w / 2, y: L.start.y + L.start.h / 2 };

// Chart card lives to the right of the app window on the stage.
const CHART_STAGE = { x: 1530, y: 175 };
const CHART_M: Mat = translate(CHART_STAGE.x - CH.clip.x, CHART_STAGE.y - CH.clip.y);
const CHART_CLIP: Clip = { x: CH.clip.x + 1, y: CH.clip.y + 1, w: CH.clip.w - 2, h: CH.clip.h - 2, r: 14 };

/* ─────────────────────────── Chart line ─────────────────────────── */

export const LINE_N = 1024;
export const LINE_X0 = CH.line[0][0];
export const LINE_X1 = CH.line[CH.line.length - 1][0];
export const LINE_DX = (LINE_X1 - LINE_X0) / (LINE_N - 1);
/** Line y resampled at uniform x (chart page coords). */
export const LINE_Y: Float32Array = (() => {
  const out = new Float32Array(LINE_N);
  const pts = CH.line;
  let j = 0;
  for (let i = 0; i < LINE_N; i++) {
    const x = LINE_X0 + i * LINE_DX;
    while (j < pts.length - 2 && pts[j + 1][0] < x) j++;
    const [x0, y0] = pts[j];
    const [x1, y1] = pts[j + 1];
    const u = x1 === x0 ? 0 : clamp((x - x0) / (x1 - x0));
    out[i] = y0 + (y1 - y0) * u;
  }
  return out;
})();
export const LINE_TOP = Math.min(...LINE_Y);
export const LINE_BASE = CH.line[0][1];

function lineYAt(x: number, src: Float32Array = LINE_Y) {
  const f = clamp((x - LINE_X0) / LINE_DX, 0, LINE_N - 1);
  const i = Math.min(LINE_N - 2, Math.floor(f));
  return lerp(src[i], src[i + 1], f - i);
}
/** Heavily smoothed copy for the camera so it glides over the staircase. */
const LINE_SMOOTH: Float32Array = (() => {
  const sigma = 46 / LINE_DX;
  const rad = Math.ceil(sigma * 3);
  const w: number[] = [];
  for (let k = -rad; k <= rad; k++) w.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
  const out = new Float32Array(LINE_N);
  for (let i = 0; i < LINE_N; i++) {
    let s = 0;
    let n = 0;
    for (let k = -rad; k <= rad; k++) {
      const j = clamp(i + k, 0, LINE_N - 1);
      s += LINE_Y[j] * w[k + rad];
      n += w[k + rad];
    }
    out[i] = s / n;
  }
  return out;
})();

const drawEase = bezier(0.42, 0, 0.28, 1);
function tipX(t: number) {
  return lerp(LINE_X0, LINE_X1, drawEase(prog(t, B.draw0, B.draw1)));
}

/* ─────────────────────────── Camera ─────────────────────────── */

type Cam = { x: number; y: number; z: number };
type Shot = (t: number) => Cam;

function fit(r: Rect, v: View, pad = 0.06): Cam {
  const z = Math.min((v.w * (1 - 2 * pad)) / r.w, (v.h * (1 - 2 * pad)) / r.h);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, z };
}
/** Keep an in-app shot inside the app window (no backdrop peeking in). */
function cover(c: Cam, v: View, r: Rect = APP): Cam {
  const z = Math.max(c.z, v.w / r.w, v.h / r.h);
  const hw = v.w / z / 2;
  const hh = v.h / z / 2;
  return { z, x: clamp(c.x, r.x + hw, r.x + r.w - hw), y: clamp(c.y, r.y + hh, r.y + r.h - hh) };
}
function mixCam(a: Cam, b: Cam, u: number): Cam {
  if (u <= 0) return a;
  if (u >= 1) return b;
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)) };
}
const stageRect = (r: Rect, m: Mat): Rect => ({ x: r.x + m[4], y: r.y + m[5], w: r.w, h: r.h });

function camera(t: number, v: View): Cam {
  const still = (c: Cam): Shot => () => c;
  const L0 = fit(APP, v, 0.07);
  const L1 = cover(fit({ x: 262, y: 176, w: 830, h: 520 }, v, 0.03), v);
  const r = rowWin(S1);
  const L2 = cover(fit({ x: 270, y: r.y - 62, w: 480, h: 190 }, v, 0.04), v);
  const L3 = cover(fit({ x: 284, y: r.y - 30, w: 440, h: 250 }, v, 0.04), v);
  const btnWin = { x: btnDoc.x, y: btnDoc.y - S1 };
  const L4 = cover(fit({ x: btnWin.x - 125, y: btnWin.y - 52, w: 250, h: 104 }, v, 0.04), v);
  const L5: Cam = { x: btnWin.x, y: btnWin.y, z: L4.z * 1.9 };
  const card = LS.loadCard;
  const M0: Shot = (tt) => {
    const c = fit({ x: card.x - 22, y: card.y - 18, w: card.w + 44, h: card.h + 36 }, v, 0.05);
    return cover({ ...c, z: c.z * (1 + 0.045 * smoothstep(prog(tt, 3.3, 4.3))) }, v);
  };
  const rb = LS.readyBtn;
  const M1 = cover(fit({ x: rb.x - 40, y: rb.y - 92, w: rb.w + 80, h: rb.h + 150 }, v, 0.05), v);
  const U0 = cover(fit({ x: LS.pane.x - 8, y: LS.pane.y - 4, w: LS.word.x + LS.word.w - LS.pane.x + 16, h: LS.pane.h + 12 }, v, 0.04), v);
  const W: Shot = (tt) => {
    const u = smoothstep(prog(tt, 5.55, 7.15));
    const s = lerp(1, 0.9, u);
    const cx = lerp(975, 1018, u);
    const cy = LS.word.y + LS.word.h / 2;
    return cover(fit({ x: cx - 165 * s, y: cy - 64 * s, w: 330 * s, h: 128 * s }, v, 0.04), v);
  };
  const S0 = cover(fit({ x: SM.card.x - 16, y: SM.card.y - 14, w: SM.card.w + 32, h: SM.card.h + 28 }, v, 0.05), v);
  const tile = SM.xpTile;
  const S2: Shot = (tt) => {
    const c = fit({ x: tile.x - 66, y: tile.y - 40, w: tile.w + 132, h: tile.h + 80 }, v, 0.04);
    return cover({ ...c, z: c.z * (1 + 0.05 * smoothstep(prog(tt, 8.4, 9.2))) }, v);
  };
  const follow: Shot = (tt) => {
    const x = tipX(tt);
    const y = lineYAt(x - 30, LINE_SMOOTH);
    const c = fit({ x: x - 170 + 58, y: y - 110 - 18, w: 340, h: 220 }, v, 0.04);
    const k = cover(c, v, { x: CH.clip.x + 2, y: CH.clip.y + 2, w: CH.clip.w - 4, h: CH.clip.h - 4 });
    return { x: k.x + CHART_M[4], y: k.y + CHART_M[5], z: k.z };
  };
  const C1 = fit(stageRect({ x: CH.clip.x, y: CH.clip.y, w: CH.clip.w, h: CH.clip.h }, CHART_M), v, 0.06);
  const C2: Cam = { ...C1, z: C1.z * 0.82 };

  const moves: { t0: number; t1: number; to: Shot; ease: (u: number) => number }[] = [
    { t0: 0.04, t1: 1.24, to: still(L1), ease: EASE.glide },
    { t0: 0.96, t1: 1.72, to: still(L2), ease: EASE.arrive },
    { t0: 1.86, t1: 2.4, to: still(L3), ease: EASE.move },
    { t0: 2.36, t1: 2.74, to: still(L4), ease: EASE.move },
    { t0: 2.7, t1: 3.02, to: still(L5), ease: easeInCubic },
    { t0: 2.92, t1: 3.44, to: M0, ease: EASE.arrive },
    { t0: 4.18, t1: 4.62, to: still(M1), ease: EASE.move },
    { t0: 4.74, t1: 5.26, to: still(U0), ease: EASE.arrive },
    { t0: 5.4, t1: 5.98, to: W, ease: EASE.move },
    { t0: 7.38, t1: 7.92, to: still(S0), ease: EASE.arrive },
    { t0: 7.94, t1: 8.46, to: S2, ease: EASE.move },
    { t0: B.whip0, t1: B.whip1, to: follow, ease: EASE.whip },
    { t0: B.full0, t1: B.full1, to: still(C1), ease: EASE.move },
    { t0: 12.3, t1: 13.3, to: still(C2), ease: EASE.glide },
  ];
  let c = L0;
  for (const mv of moves) {
    if (t <= mv.t0) break;
    c = mixCam(c, mv.to(t), mv.ease(prog(t, mv.t0, mv.t1)));
  }
  return c;
}

/* ─────────────────────────── Cursor ─────────────────────────── */

type CursorKey = { t0: number; t1: number; p0: [number, number]; p3: [number, number]; c1?: [number, number]; c2?: [number, number] };

function cursorPos(t: number, path: CursorKey[]): [number, number] {
  let p = path[0].p0;
  for (const k of path) {
    if (t < k.t0) break;
    const u = EASE.glide(prog(t, k.t0, k.t1));
    const c1 = k.c1 ?? [lerp(k.p0[0], k.p3[0], 0.25) + 40, lerp(k.p0[1], k.p3[1], 0.25)];
    const c2 = k.c2 ?? [lerp(k.p0[0], k.p3[0], 0.75), lerp(k.p0[1], k.p3[1], 0.75) + 18];
    p = cubicPt(k.p0, c1, c2, k.p3, u);
  }
  return p;
}

const pressScale = (t: number, tc: number) => {
  const down = prog(t, tc - 0.05, tc);
  const up = prog(t, tc + 0.04, tc + 0.18);
  return 1 - 0.14 * EASE.move(down) + 0.14 * easeOutCubic(up);
};

/* ─────────────────────────── Frame ─────────────────────────── */

export function frame(time: number, v: View): Frame {
  const t = time / PACE;
  const cam = camera(Math.max(0, t), v);
  const C: Mat = [cam.z, 0, 0, cam.z, v.w / 2 - cam.z * cam.x, v.h / 2 - cam.z * cam.y];
  const items: Item[] = [];
  const groups: Record<string, number> = {};
  const win: Clip = { ...APP, r: APP_R };
  const intro = time < 0 ? clamp(1 + time / LEAD_IN) : 1;

  const learnA = (1 - prog(t, B.nav0, B.nav1)) * intro;
  const modalA = t < B.nav0 - 0.02 ? 0 : 1 - prog(t, B.modalOut0, B.modalOut1);
  const uiA = t >= B.modalOut0 - 0.1 && t < B.sum1 + 0.05 ? 1 : 0;
  const sumA = prog(t, B.sum0, B.sum1) * (t < B.whip1 + 0.25 ? 1 : 0);
  const appVisible = t < B.whip1 + 0.25;
  groups.learn = learnA;
  groups.modal = modalA;
  groups.ui = uiA;
  groups.summary = sumA;

  /* App window shadow (only matters while the window edge is on screen). */
  if (appVisible) {
    items.push({ kind: "shadow", id: "app-shadow-a", group: "", m: C, rect: APP, r: APP_R, sigma: 46, dy: 30, alpha: 0.32 * intro });
    items.push({ kind: "shadow", id: "app-shadow-b", group: "", m: C, rect: APP, r: APP_R, sigma: 7, dy: 4, alpha: 0.16 * intro });
  }

  /* ── Lesson UI (signing) ── */
  if (uiA > 0) {
    const g = "ui";
    items.push({ kind: "img", id: "ui", group: g, tex: "lesson-ui", m: C, clip: win, alpha: 1 });
    // Hold bar: blue fill grows, flips green on confirm, then resets.
    const bar = LS.bar;
    for (let i = 0; i < 4; i++) {
      const [h0, h1] = B.holds[i];
      const blueOn = t >= h0 && t < h1 + 0.16;
      if (blueOn) {
        const p = t < h1 ? smoothstep(prog(t, h0, h1)) : 1;
        items.push({ kind: "img", id: `bar-b${i}`, group: g, tex: "bar-blue", m: C, clip: win, alpha: 1, wipe: { x: lerp(bar.x - 2, bar.x + bar.w + 4, p), soft: 2 } });
        if (t >= h1) items.push({ kind: "img", id: `bar-g${i}`, group: g, tex: "bar-green", m: C, clip: win, alpha: 1 - prog(t, h1 + 0.1, h1 + 0.16) });
      }
    }
    // Detection readout pill: "You are holding up: X" → ✓ → next letter.
    const letters = ["P", "E", "R", "U"] as const;
    for (let i = 0; i < 4; i++) {
      const [, h1] = B.holds[i];
      const from = i === 0 ? B.modalOut1 + 0.02 : B.holds[i - 1][1] + 0.22;
      const a = prog(t, from, from + 0.1) * (t < h1 ? 1 : 0);
      if (a > 0) {
        const pop = easeOutBack(prog(t, from, from + 0.22), 1.6);
        const pr = LS.pill;
        const s = lerp(0.92, 1, pop);
        items.push({ kind: "img", id: `pill-${i}`, group: g, tex: `pill-${letters[i]}` as TexName, m: mul(C, scaleAbout(s, pr.x + pr.w / 2, pr.y + pr.h / 2)), clip: win, alpha: a });
      }
      const ca = t >= h1 && t < h1 + 0.24 ? 1 - prog(t, h1 + 0.17, h1 + 0.24) : 0;
      if (ca > 0) {
        const pr = LS.check;
        const s = lerp(0.8, 1, easeOutBack(prog(t, h1, h1 + 0.16), 2));
        items.push({ kind: "img", id: `check-${i}`, group: g, tex: "pill-check", m: mul(C, scaleAbout(s, pr.x + pr.w / 2, pr.y + pr.h / 2)), clip: win, alpha: ca });
      }
    }
    // The word. Success pulse (the app's own scale 1.08 yoyo).
    const w = LS.word;
    const pulse = t < B.success ? 0 : Math.sin(Math.PI * prog(t, B.success, B.success + 0.32));
    const wm = mul(C, scaleAbout(1 + 0.08 * pulse, w.x + w.w / 2, w.y + w.h / 2));
    const wordIn = prog(t, B.modalOut0 + 0.06, B.modalOut1 + 0.1);
    const pop = easeOutBack(wordIn, 1.2);
    const wmIn = mul(wm, scaleAbout(lerp(0.85, 1, pop), w.x + w.w / 2, w.y + w.h / 2));
    items.push({ kind: "img", id: "word-0", group: g, tex: "word-0", m: wmIn, clip: win, alpha: wordIn });
    for (let i = 0; i < 4; i++) {
      const lt = LS.letters[i];
      const h1 = B.holds[i][1];
      if (t < h1) continue;
      const f = EASE.move(prog(t, h1, h1 + 0.2));
      const soft = lt.w * 0.35;
      const sw = soft * 0.6 + 2;
      items.push({
        kind: "img",
        id: `word-g${i}`,
        group: g,
        tex: "word-4",
        m: wmIn,
        clip: { x: lt.x - (i === 0 ? 30 : 0), y: w.y - 40, w: lt.w + (i === 0 ? 30 : 0) + (i === 3 ? 30 : 0), h: w.h + 80, r: 0 },
        alpha: 1,
        wipe: { x: lerp(lt.x - sw - (i === 0 ? 30 : 0), lt.x + lt.w + sw + (i === 3 ? 30 : 0), f), soft },
      });
      const glow = Math.exp(-((t - h1 - 0.18) ** 2) / 0.018);
      if (glow > 0.01) {
        items.push({
          kind: "glow",
          id: `glow-${i}`,
          group: g,
          m: wmIn,
          x: lt.x + lt.w / 2,
          y: lt.y + lt.h * 0.55,
          rx: lt.w * 0.9,
          ry: lt.h * 0.7,
          color: [74, 222, 128],
          alpha: 0.2 * glow,
        });
      }
    }
  }

  /* ── Modal (load models → start lesson) ── */
  if (modalA > 0 && t < B.modalOut1 + 0.01) {
    const g = "modal";
    items.push({ kind: "img", id: "modal-bg", group: g, tex: "lesson-backdrop", m: C, clip: win, alpha: 1 });
    items.push({ kind: "img", id: "ready-card", group: g, tex: "lesson-ready-card", m: C, clip: win, alpha: 1 });
    const hov = prog(t, B.hoverStart, B.hoverStart + 0.1);
    if (hov > 0) items.push({ kind: "img", id: "ready-hover", group: g, tex: "lesson-ready-hover", m: C, clip: win, alpha: hov, feather: 9 });
    const act = prog(t, B.clickStart - 0.05, B.clickStart) * (1 - prog(t, B.clickStart + 0.1, B.clickStart + 0.2));
    if (act > 0) items.push({ kind: "img", id: "ready-active", group: g, tex: "lesson-ready-active", m: C, clip: win, alpha: act, feather: 9 });
    const loadA = 1 - prog(t, B.ready0, B.ready1);
    if (loadA > 0) {
      items.push({ kind: "img", id: "load-card", group: g, tex: "lesson-load-card", m: C, clip: win, alpha: loadA });
      // Model loading bar: two eased bursts, like a real two-file download.
      const p1 = easeOutCubic(prog(t, B.load0, B.load0 + 0.3)) * 0.42;
      const p2 = EASE.move(prog(t, B.load0 + 0.42, B.loadDone)) * 0.58;
      const p = p1 + p2;
      const bar = LS.loadBar;
      const barClip: Clip = { x: bar.x - 8, y: bar.y - 3, w: bar.w + 16, h: 9, r: 0 };
      items.push({ kind: "img", id: "load-bar", group: g, tex: "lesson-bar-full", m: C, clip: barClip, alpha: loadA, wipe: { x: lerp(bar.x - 2, bar.x + bar.w + 4, p), soft: 1.5 } });
      const lab = prog(t, B.loadDone - 0.04, B.loadDone + 0.06) * loadA;
      if (lab > 0) items.push({ kind: "img", id: "load-label", group: g, tex: "lesson-bar-full", m: C, clip: { x: bar.x - 8, y: bar.y + 8, w: bar.w + 16, h: 30, r: 0 }, alpha: lab });
    }
  }

  /* ── Learn page ── */
  if (learnA > 0) {
    const g = "learn";
    const s = S1 * EASE.scroll(prog(t, B.scroll0, B.scroll1));
    const p = EASE.move(prog(t, B.expand0, B.expand1));
    const loc = [1, 1, 0, s] as const;
    const expand = { split: L.detail.y, gap: L.detail.h, p };
    const base = { group: g, m: C, clip: win, loc, expand } as const;
    items.push({ kind: "img", id: "learn-content", tex: "learn-content", alpha: 1, ...base });
    items.push({ kind: "img", id: "learn-content-hi", tex: "learn-content-hi", alpha: 1, ...base });
    items.push({ kind: "img", id: "learn-detail-hi", tex: "learn-detail-hi", alpha: 1, ...base });
    const a0 = 1 - prog(t, B.clickRow, B.clickRow + 0.1);
    const a1 = prog(t, B.hoverRow, B.hoverRow + 0.12) * a0;
    const a2 = prog(t, B.clickRow, B.clickRow + 0.1) * (1 - prog(t, B.leaveRow, B.leaveRow + 0.16));
    if (a0 > 0) items.push({ kind: "img", id: "row-c0", tex: "learn-row-c0", alpha: a0, ...base });
    if (a1 > 0) items.push({ kind: "img", id: "row-hover", tex: "learn-row-hover", alpha: a1, ...base });
    if (a2 > 0) items.push({ kind: "img", id: "row-open", tex: "learn-row-hover-open", alpha: a2, ...base });
    const bh = prog(t, B.hoverBtn, B.hoverBtn + 0.1);
    if (bh > 0) items.push({ kind: "img", id: "start-hover", tex: "learn-start-hover", alpha: bh, feather: 10, ...base });
    const ba = prog(t, B.clickBtn - 0.05, B.clickBtn) * (1 - prog(t, B.clickBtn + 0.12, B.clickBtn + 0.24));
    if (ba > 0) items.push({ kind: "img", id: "start-active", tex: "learn-start-active", alpha: ba, feather: 10, ...base });
    items.push({ kind: "img", id: "learn-side", group: g, tex: "learn-side", m: C, clip: win, alpha: 1 });
    items.push({ kind: "img", id: "learn-top", group: g, tex: "learn-top", m: C, clip: win, alpha: 1 });
  }

  /* ── Summary + XP ── */
  if (sumA > 0) {
    const g = "summary";
    items.push({ kind: "img", id: "sum-bg", group: g, tex: "summary-backdrop", m: C, clip: win, alpha: 1 });
    items.push({ kind: "img", id: "sum-card", group: g, tex: "summary-card", m: C, clip: win, alpha: 1 });
    items.push({ kind: "img", id: "sum-tile", group: g, tex: "summary-xp-tile", m: C, clip: win, alpha: 1 });
    // XP count-up, set from the app's own glyphs, centred like the real value.
    const val = Math.round(962 * easeOutCubic(prog(t, B.count0, B.count1)));
    const text = `+${val}`;
    const atlas = SM.atlas;
    const glyph = (ch: string) => atlas.glyphs.find((gl) => gl.g === ch)!;
    const width = [...text].reduce((acc, ch) => acc + glyph(ch).w, 0);
    const cx = SM.ref.x + SM.ref.w / 2;
    const top = SM.ref.y + (SM.ref.h - atlas.box.h) / 2;
    const done = prog(t, B.count1 - 0.02, B.count1 + 0.2);
    const popS = 1 + 0.09 * Math.sin(Math.PI * done);
    const nm = mul(C, scaleAbout(popS, cx, top + atlas.box.h / 2));
    let x = cx - width / 2;
    let k = 0;
    for (const ch of text) {
      const gl = glyph(ch);
      // Each glyph is a window into the atlas: place the atlas so this glyph lands at x.
      const ax = x - gl.x;
      items.push({
        kind: "img",
        id: `xp-${k}`,
        // Digits change faster than the shutter: blur the camera move, not the glyph swap.
        freeze: true,
        group: g,
        tex: "xp-atlas",
        m: nm,
        loc: [1, 1, atlas.box.x - ax, atlas.box.y - top],
        clip: { x: x - 0.25, y: top - 4, w: gl.w + 0.5, h: atlas.box.h + 8, r: 0 },
        alpha: prog(t, B.count0 - 0.12, B.count0),
      });
      x += gl.w;
      k++;
    }
    const gA = Math.exp(-((t - B.count1 - 0.08) ** 2) / 0.03);
    if (gA > 0.01) {
      items.push({ kind: "glow", id: "xp-glow", group: g, m: C, x: cx, y: top + atlas.box.h / 2, rx: 90, ry: 40, color: [96, 165, 250], alpha: 0.32 * gA });
    }
  }

  /* ── Chart ── */
  const chartA = (t >= B.whip0 - 0.05 ? 1 : 0) * (1 - prog(t, B.chartOut0, B.chartOut1));
  groups.chart = chartA;
  if (chartA > 0) {
    const g = "chart";
    const M = mul(C, CHART_M);
    const card = { x: CHART_CLIP.x, y: CHART_CLIP.y, w: CHART_CLIP.w, h: CHART_CLIP.h };
    items.push({ kind: "shadow", id: "chart-shadow-a", group: g, m: M, rect: card, r: 14, sigma: 40, dy: 26, alpha: 0.3 });
    items.push({ kind: "shadow", id: "chart-shadow-b", group: g, m: M, rect: card, r: 14, sigma: 6, dy: 3, alpha: 0.14 });
    items.push({ kind: "img", id: "chart", group: g, tex: "chart", m: M, clip: CHART_CLIP, alpha: 1 });
    items.push({ kind: "img", id: "chart-plot", group: g, tex: "chart-plot-hi", m: M, clip: CHART_CLIP, alpha: 1 });
    const tip = tipX(t);
    const done = prog(t, B.tip0, B.tip0 + 0.2);
    items.push({ kind: "chart", id: "chart-line", group: g, m: M, tip, alpha: t >= B.draw0 ? 1 : 0, dot: 1, clip: CHART_CLIP });
    if (done > 0) {
      const tr = CH.tooltip;
      const s = lerp(0.94, 1, easeOutBack(done, 1.4));
      items.push({ kind: "shadow", id: "tip-shadow", group: g, m: mul(M, scaleAbout(s, tr.x + tr.w, tr.y + tr.h / 2)), rect: tr, r: 8, sigma: 10, dy: 6, alpha: 0.18 * done });
      items.push({ kind: "img", id: "chart-tip", group: g, tex: "chart-tip", m: mul(M, scaleAbout(s, tr.x + tr.w, tr.y + tr.h / 2)), clip: CHART_CLIP, alpha: done });
    }
  }

  /* ── Cursor + click ripples (app window space) ── */
  const cursorA =
    t < 2.0
      ? prog(t, 1.08, 1.22)
      : t < 3.2
        ? 1 - prog(t, 2.84, 2.96)
        : t < 4.6
          ? prog(t, 4.06, 4.18)
          : 1 - prog(t, 4.8, 4.92);
  if (cursorA > 0) {
    const bw = { x: btnDoc.x, y: btnDoc.y - S1 };
    const rb = LS.readyBtn;
    const path: CursorKey[] =
      t < 3.2
        ? [
            { t0: 1.08, t1: 1.62, p0: [720, 640], p3: [520, 356], c1: [690, 520], c2: [560, 380] },
            { t0: 2.04, t1: 2.48, p0: [520, 356], p3: [bw.x + 14, bw.y + 6], c1: [500, 420], c2: [bw.x + 34, bw.y - 30] },
          ]
        : [{ t0: 4.06, t1: 4.54, p0: [930, 700], p3: [rb.x + rb.w / 2 + 22, rb.y + rb.h / 2 + 4], c1: [900, 620], c2: [rb.x + rb.w / 2 + 60, rb.y + rb.h / 2 + 30] }];
    const [px, py] = cursorPos(t, path);
    const clickT = t < 2.3 ? B.clickRow : t < 3.2 ? B.clickBtn : B.clickStart;
    const ps = pressScale(t, clickT);
    // Keep the cursor a sane on-screen size regardless of camera zoom.
    const target = clamp(cam.z, 1, 1.9) / cam.z;
    const size = 22 * target;
    // Position lives in the matrix (not the rect) so the cursor gets motion blur.
    const cm = mul(C, mul(translate(px, py), scaleM(ps)));
    items.push({ kind: "img", id: "cursor", group: "", tex: "cursor", m: cm, rect: { x: -size * 0.25, y: -size * 0.2, w: size, h: size * 1.25 }, alpha: cursorA });
    for (const [tc, idc] of [
      [B.clickRow, "r1"],
      [B.clickBtn, "r2"],
      [B.clickStart, "r3"],
    ] as const) {
      const u = prog(t, tc, tc + 0.5);
      if (u > 0 && u < 1 && Math.abs(t - clickT) < 0.6) {
        items.push({
          kind: "ring",
          id: `ripple-${idc}`,
          group: "",
          m: C,
          x: cursorPos(tc, path)[0],
          y: cursorPos(tc, path)[1],
          r: lerp(6, 30, easeOutCubic(u)) * target,
          width: lerp(5, 1.5, u) * target,
          color: [37, 99, 235],
          alpha: 0.5 * (1 - u) * cursorA,
        });
      }
    }
  }

  /* ── Wordmark end card (panel space): white "Signpost" on the blue stage ── */
  if (t >= B.logo0) {
    const fade = EASE.move(prog(t, B.logo0, B.logo0 + 0.45));
    const grow = EASE.arrive(prog(t, B.logo0, B.logo0 + 0.8));
    const out = 1 - prog(t, B.logoOut0, B.logoOut1);
    const wordW = clamp(Math.min(v.w * 0.42, v.h * 0.62), 150, 560);
    const k = wordW / WORDMARK.ink.w;
    const wordH = WORDMARK.ink.h * k;
    const drift = 1 + 0.03 * prog(t, B.logo0, B.logoOut1);
    const P: Mat = scaleAbout(drift * lerp(0.92, 1, grow), v.w / 2, v.h / 2);
    // Optically centred: nudge down so the x-height, not the descenders, sits on the midline.
    const x0 = v.w / 2 - wordW / 2;
    const y0 = v.h / 2 - wordH / 2 + wordH * 0.06;
    const rect = { x: x0 - WORDMARK.ink.x * k, y: y0 - WORDMARK.ink.y * k, w: WORDMARK.w * k, h: WORDMARK.h * k };
    // Soft left-to-right reveal.
    const soft = wordW * 0.45;
    const wipeX = lerp(x0 - soft, x0 + wordW + soft, EASE.glide(prog(t, B.logo0, B.logo0 + 0.75)));
    groups.logo = out;
    items.push({ kind: "img", id: "wordmark", group: "logo", tex: "wordmark", m: P, rect, alpha: fade, wipe: { x: wipeX, soft } });
  }

  return { items, groups };
}

/** Which caption is active at t (for the DOM caption chip). */
export function captionAt(t: number) {
  return CAPTIONS.findIndex((c) => t >= c.t0 && t < c.t1);
}
