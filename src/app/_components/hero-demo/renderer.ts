// WebGL2 compositor for the hero demo.
//
// Every layer is a real product capture. Each display frame samples the pure
// storyboard (`frame(t)`) at K sub-frame times across a virtual shutter, and
// the fragment shaders integrate the layer over those K transforms with a
// per-pixel jitter, giving true temporal motion blur that scales with speed.

import { ASSETS, type AssetName } from "./manifest";
import { type Mat, type Rect, apply, invert } from "./math";
import {
  type Clip,
  type Item,
  type TexName,
  type View,
  LINE_BASE,
  LINE_DX,
  LINE_N,
  LINE_TOP,
  LINE_X0,
  LINE_X1,
  LINE_Y,
  frame as buildFrame,
} from "./timeline";

const MAXB = 41; // max shutter boundaries => up to 40 samples per pixel
/** Chart plot area (world coords) with room for the stroke and the tip halo. */
const CHART_PLOT: Rect = { x: LINE_X0 - 16, y: LINE_TOP - 16, w: LINE_X1 - LINE_X0 + 32, h: LINE_BASE - LINE_TOP + 32 };

const VS = `#version 300 es
in vec2 aPos;
uniform vec4 uBox;
uniform vec2 uCanvas;
void main() {
  vec2 p = uBox.xy + aPos * uBox.zw;
  gl_Position = vec4(p.x / uCanvas.x * 2.0 - 1.0, 1.0 - p.y / uCanvas.y * 2.0, 0.0, 1.0);
}`;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
#define MAXB ${MAXB}
uniform vec2 uCanvas;
out vec4 o;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float sdRR(vec2 p, vec4 r, float rad) {
  vec2 hs = r.zw * 0.5;
  vec2 q = abs(p - (r.xy + hs)) - hs + rad;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}
`;

const FS_IMG = `${COMMON}
uniform sampler2D uTex;
uniform int uK;
uniform vec3 uInvA[MAXB];
uniform vec3 uInvB[MAXB];
uniform vec4 uLoc[MAXB];
uniform vec4 uPar[MAXB];
uniform vec4 uRect;
uniform vec4 uClip;
uniform float uClipR;
uniform vec3 uExpand;
uniform vec2 uWipe;
uniform vec4 uTint;
uniform float uFeather;
void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  float n = ign(gl_FragCoord.xy);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (int k = 0; k < MAXB - 1; k++) {
    if (k >= uK) break;
    float sw = 1.0 - 0.6 * abs(2.0 * (float(k) + n) / float(uK) - 1.0);
    wsum += sw;
    vec3 A = mix(uInvA[k], uInvA[k + 1], n);
    vec3 B = mix(uInvB[k], uInvB[k + 1], n);
    vec4 L = mix(uLoc[k], uLoc[k + 1], n);
    vec4 P = mix(uPar[k], uPar[k + 1], n);
    vec2 win = vec2(dot(A, vec3(px, 1.0)), dot(B, vec3(px, 1.0)));
    float pxw = length(vec2(A.x, B.x));
    float cov = P.x;
    if (uClipR >= 0.0) cov *= clamp(0.5 - sdRR(win, uClip, uClipR) / pxw, 0.0, 1.0);
    if (cov <= 0.0) continue;
    vec2 w = win * L.xy + L.zw;
    if (uExpand.z > 0.5 && w.y >= uExpand.x + uExpand.y * P.y) w.y += uExpand.y * (1.0 - P.y);
    vec2 uv = (w - uRect.xy) / uRect.zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
    if (uWipe.x > 0.5) cov *= clamp((P.z - w.x) / uWipe.y + 0.5, 0.0, 1.0);
    if (uFeather > 0.0) {
      vec2 e = min(w - uRect.xy, uRect.xy + uRect.zw - w);
      cov *= smoothstep(0.0, uFeather, min(e.x, e.y));
    }
    vec2 gx = vec2(A.x, B.x) * L.xy / uRect.zw;
    vec2 gy = vec2(A.y, B.y) * L.xy / uRect.zw;
    acc += textureGrad(uTex, uv, gx, gy) * (cov * sw);
  }
  vec4 c = acc / max(wsum, 1e-4);
  c.rgb = mix(c.rgb, uTint.rgb * c.a, uTint.a);
  o = c;
}`;

const FS_CHART = `${COMMON}
uniform highp sampler2D uLine;
uniform int uN;
uniform float uX0;
uniform float uDX;
uniform int uK;
uniform int uM;
uniform vec3 uInvA[MAXB];
uniform vec3 uInvB[MAXB];
uniform vec4 uPar[MAXB];
uniform vec4 uClip;
uniform float uClipR;
uniform float uTop;
uniform float uBase;
float Y(int i) { return texelFetch(uLine, ivec2(clamp(i, 0, uN - 1), 0), 0).r; }
float yAt(float x) {
  float f = clamp((x - uX0) / uDX, 0.0, float(uN - 1));
  int i = min(int(floor(f)), uN - 2);
  return mix(Y(i), Y(i + 1), f - float(i));
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 over(vec4 top, vec4 bottom) { return top + bottom * (1.0 - top.a); }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  float n = ign(gl_FragCoord.xy);
  vec4 acc = vec4(0.0);
  const vec3 STROKE = vec3(59.0, 130.0, 246.0) / 255.0;
  float wsum = 0.0;
  for (int k = 0; k < MAXB - 1; k++) {
    if (k >= uK) break;
    float sw = 1.0 - 0.6 * abs(2.0 * (float(k) + n) / float(uK) - 1.0);
    wsum += sw;
    vec3 A = mix(uInvA[k], uInvA[k + 1], n);
    vec3 B = mix(uInvB[k], uInvB[k + 1], n);
    vec4 P = mix(uPar[k], uPar[k + 1], n);
    vec2 w = vec2(dot(A, vec3(px, 1.0)), dot(B, vec3(px, 1.0)));
    float pxw = length(vec2(A.x, B.x));
    float clipCov = clamp(0.5 - sdRR(w, uClip, uClipR) / pxw, 0.0, 1.0);
    if (clipCov <= 0.0) continue;
    float tip = P.y;
    float fi = (w.x - uX0) / uDX;
    int i0 = int(floor(fi));
    vec4 col = vec4(0.0);
    // Area under the curve (recharts gradient: 96,165,250 @ .55 -> 37,99,235 @ .05).
    if (w.x >= uX0 - pxw && w.x <= tip + pxw) {
      float yl = yAt(w.x);
      float inA = clamp((w.y - yl) / pxw + 0.5, 0.0, 1.0)
        * clamp((uBase - w.y) / pxw + 0.5, 0.0, 1.0)
        * clamp((tip - w.x) / pxw + 0.5, 0.0, 1.0)
        * clamp((w.x - uX0) / pxw + 0.5, 0.0, 1.0);
      float g = clamp((w.y - uTop) / (uBase - uTop), 0.0, 1.0);
      vec3 c = mix(vec3(96.0, 165.0, 250.0) / 255.0, vec3(37.0, 99.0, 235.0) / 255.0, g);
      float a = mix(0.55, 0.05, g) * inA;
      col = vec4(c * a, a);
    }
    // 2.5px stroke.
    float d = 1e9;
    for (int j = -16; j <= 16; j++) {
      if (j < -uM || j > uM) continue;
      int ia = i0 + j;
      if (ia < 0 || ia >= uN - 1) continue;
      float xa = uX0 + float(ia) * uDX;
      if (xa > tip) continue;
      float xb = min(xa + uDX, tip);
      float ya = Y(ia);
      float yb = mix(ya, Y(ia + 1), (xb - xa) / uDX);
      d = min(d, sdSeg(w, vec2(xa, ya), vec2(xb, yb)));
    }
    float lc = clamp((1.25 - d) / pxw + 0.5, 0.0, 1.0);
    col = over(vec4(STROKE, 1.0) * lc, col);
    // Tip: soft halo + white ring + blue core.
    vec2 tp = vec2(tip, yAt(tip));
    float dd = length(w - tp);
    float halo = P.z * 0.22 * exp(-dd * dd / (2.0 * 9.0 * 9.0));
    col = over(vec4(STROKE * halo, halo), col);
    float ring = clamp((5.6 - dd) / pxw + 0.5, 0.0, 1.0) * P.z;
    col = over(vec4(ring), col);
    float core = clamp((3.9 - dd) / pxw + 0.5, 0.0, 1.0) * P.z;
    col = over(vec4(STROKE, 1.0) * core, col);
    acc += col * (clipCov * P.x * sw);
  }
  o = acc / max(wsum, 1e-4);
}`;

const FS_SHAPE = `${COMMON}
uniform vec3 uA;
uniform vec3 uB;
uniform int uMode;
uniform vec4 uRect;
uniform float uR;
uniform float uSigma;
uniform vec4 uColor;
uniform vec4 uShape;
// Fast rounded-rectangle shadows (Evan Wallace).
vec2 erf2(vec2 x) {
  vec2 s = sign(x), a = abs(x);
  x = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
  x *= x;
  return s - s / (x * x);
}
float gaussian(float x, float sigma) { return exp(-(x * x) / (2.0 * sigma * sigma)) / (2.5066283 * sigma); }
float shadowX(float x, float y, float sigma, float corner, vec2 halfSize) {
  float delta = min(halfSize.y - corner - abs(y), 0.0);
  float curved = halfSize.x - corner + sqrt(max(0.0, corner * corner - delta * delta));
  vec2 integral = 0.5 + 0.5 * erf2((x + vec2(-curved, curved)) * (sqrt(0.5) / sigma));
  return integral.y - integral.x;
}
float boxShadow(vec2 lower, vec2 upper, vec2 p, float sigma, float corner) {
  vec2 center = (lower + upper) * 0.5;
  vec2 halfSize = (upper - lower) * 0.5;
  p -= center;
  float low = p.y - halfSize.y;
  float high = p.y + halfSize.y;
  float start = clamp(-3.0 * sigma, low, high);
  float end = clamp(3.0 * sigma, low, high);
  float stp = (end - start) / 6.0;
  float y = start + stp * 0.5;
  float v = 0.0;
  for (int i = 0; i < 6; i++) {
    v += shadowX(p.x, p.y - y, sigma, corner, halfSize) * gaussian(y, sigma) * stp;
    y += stp;
  }
  return v;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 w = vec2(dot(uA, vec3(px, 1.0)), dot(uB, vec3(px, 1.0)));
  float pxw = length(vec2(uA.x, uB.x));
  float a = 0.0;
  if (uMode == 0) {
    a = boxShadow(uRect.xy, uRect.xy + uRect.zw, w, uSigma, uR);
  } else if (uMode == 1) {
    vec2 d = (w - uShape.xy) / uShape.zw;
    a = exp(-2.2 * dot(d, d));
  } else {
    float d = abs(length(w - uShape.xy) - uShape.z);
    a = clamp((uShape.w * 0.5 - d) / pxw + 0.5, 0.0, 1.0);
  }
  a *= uColor.a;
  o = vec4(uColor.rgb * a, a);
}`;

const FS_COMPOSITE = `${COMMON}
uniform sampler2D uTex;
uniform float uAlpha;
void main() {
  o = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0) * uAlpha;
}`;

type Tex = { tex: WebGLTexture; w: number; h: number; world: Rect };
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export type Quality = { maxSamples: number; shutter: number };
export type AssetSet = "hd" | "sd";

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
}

function program(gl: WebGL2RenderingContext, fs: string): Prog {
  const p = compile(gl, VS, fs);
  const u: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i)!;
    const name = info.name.replace(/\[0\]$/, "");
    u[name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}

async function decode(src: string): Promise<ImageBitmap> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`asset ${src}: ${res.status}`);
  const blob = await res.blob();
  return createImageBitmap(blob, { premultiplyAlpha: "premultiply" });
}

function cursorCanvas(): HTMLCanvasElement {
  // 4:5 canvas, hotspot at (25%, 20%) to match the timeline's cursor rect.
  const W = 160;
  const H = 200;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const s = 6.2;
  g.translate(40, 40);
  g.scale(s, s);
  const path = new Path2D("M0 0 L0 16.2 L3.9 12.5 L6.45 18.35 L8.95 17.25 L6.45 11.55 L11.6 11.55 Z");
  g.shadowColor = "rgba(15,23,42,0.35)";
  g.shadowBlur = 10;
  g.shadowOffsetY = 3;
  g.lineJoin = "round";
  g.lineWidth = 2.2;
  g.strokeStyle = "#ffffff";
  g.stroke(path);
  g.shadowColor = "transparent";
  g.fillStyle = "#0f172a";
  g.fill(path);
  g.stroke(path);
  g.fillStyle = "#0f172a";
  g.fill(path);
  return c;
}

export class HeroRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private img: Prog;
  private chart: Prog;
  private shape: Prog;
  private comp: Prog;
  private vao: WebGLVertexArrayObject;
  private textures = new Map<TexName, Tex>();
  private lineTex: WebGLTexture;
  private fbo: { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number } | null = null;
  private view: View = { w: 1, h: 1 };
  private dpr = 1;
  quality: Quality = { maxSamples: 24, shutter: 1 / 60 };
  private bufA = new Float32Array(MAXB * 3);
  private bufB = new Float32Array(MAXB * 3);
  private bufL = new Float32Array(MAXB * 4);
  private bufP = new Float32Array(MAXB * 4);
  lost = false;

  constructor(canvas: HTMLCanvasElement, opts: { preserve?: boolean } = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: !!opts.preserve,
      powerPreference: "default",
    });
    if (!gl) throw new Error("webgl2 unavailable");
    this.gl = gl;
    this.img = program(gl, FS_IMG);
    this.chart = program(gl, FS_CHART);
    this.shape = program(gl, FS_SHAPE);
    this.comp = program(gl, FS_COMPOSITE);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // Chart line lookup (R32F, fetched without filtering).
    this.lineTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, LINE_N, 1, 0, gl.RED, gl.FLOAT, LINE_Y);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
    });
  }

  static supported() {
    try {
      const c = document.createElement("canvas");
      return !!c.getContext("webgl2");
    } catch {
      return false;
    }
  }

  get maxTextureSize() {
    return this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;
  }

  private upload(name: TexName, source: TexImageSource, w: number, h: number, world: Rect) {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(source instanceof ImageBitmap));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(name, { tex, w, h, world });
  }

  /** Fetch + decode everything (off the main thread), then upload a few per frame. */
  async load(set: AssetSet, onProgress?: (done: number, total: number) => void) {
    const names = Object.keys(ASSETS) as AssetName[];
    const jobs: { name: TexName; src: string; world: Rect }[] = names.map((name) => ({
      name,
      src: ASSETS[name].files[set].src,
      world: ASSETS[name].world,
    }));
    jobs.push({ name: "wordmark", src: "/hero-demo/wordmark.webp", world: { x: 0, y: 0, w: 1, h: 1 } });
    const total = jobs.length + 1;
    let done = 0;
    const decoded = await Promise.all(
      jobs.map(async (j) => {
        const bmp = await decode(j.src);
        onProgress?.(++done, total * 2);
        return { ...j, bmp };
      }),
    );
    const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
    let budget = 0;
    for (const d of decoded) {
      if (this.lost) throw new Error("context lost");
      this.upload(d.name, d.bmp, d.bmp.width, d.bmp.height, d.world);
      d.bmp.close();
      budget += d.bmp.width * d.bmp.height || 4e6;
      if (budget > 6e6) {
        budget = 0;
        await nextFrame();
      }
      onProgress?.(total + ++done - jobs.length, total * 2);
    }
    const cur = cursorCanvas();
    this.upload("cursor", cur, cur.width, cur.height, { x: 0, y: 0, w: 1, h: 1 });
    onProgress?.(total * 2, total * 2);
  }

  resize(cssW: number, cssH: number, dpr: number) {
    this.view = { w: Math.max(1, cssW), h: Math.max(1, cssH) };
    this.dpr = dpr;
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  private ensureFbo(w: number, h: number) {
    const gl = this.gl;
    if (this.fbo && this.fbo.w === w && this.fbo.h === h) return this.fbo;
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo.fb);
      gl.deleteTexture(this.fbo.tex);
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fbo = { fb, tex, w, h };
    return this.fbo;
  }

  /** Device-px affine for an item at one shutter boundary. */
  private dev(m: Mat): Mat {
    const d = this.dpr;
    return [m[0] * d, m[1] * d, m[2] * d, m[3] * d, m[4] * d, m[5] * d];
  }

  /** Visible region of an image item in window coords (asset rect unscrolled by `loc`, expanded, clipped). */
  private winRect(item: Item & { kind: "img" }, rect: Rect, loc: readonly number[]): Rect {
    let r: Rect = { x: (rect.x - loc[2]) / loc[0], y: (rect.y - loc[3]) / loc[1], w: rect.w / loc[0], h: rect.h / loc[1] };
    if (item.expand) r = { ...r, y: r.y - item.expand.gap, h: r.h + item.expand.gap * 2 };
    if (item.clip) r = intersect(r, item.clip);
    return r;
  }

  /** On-screen box (device px, clamped to the canvas) an item covers under matrix m. */
  private footprint(item: Item, m: Mat): [number, number, number, number] | null {
    if (item.kind === "img") {
      const tex = this.textures.get(item.tex);
      if (!tex) return null;
      return this.boxOf(this.winRect(item, item.rect ?? tex.world, item.loc ?? [1, 1, 0, 0]), [m]);
    }
    if (item.kind === "chart") return this.boxOf(intersect(CHART_PLOT, item.clip), [m]);
    return null;
  }

  /**
   * Screen-space displacement (device px) of an item between two shutter
   * boundaries, measured over the item's own on-screen footprint.
   */
  private disp(a: Item, b: Item) {
    let ma = this.dev(a.m);
    let mb = this.dev(b.m);
    let box = this.footprint(a, ma);
    if (!box) {
      // Off-screen at the start of the shutter: measure from the other end instead.
      box = this.footprint(b, mb);
      if (!box) return 0;
      [a, b] = [b, a];
      [ma, mb] = [mb, ma];
    }
    const inv = invert(ma);
    const [bx0, by0, bw, bh] = box;
    const la = a.kind === "img" && a.loc && !a.freeze ? a.loc : null;
    const lb = b.kind === "img" && b.loc && !b.freeze ? b.loc : null;
    let best = 0;
    for (const [x, y] of [
      [bx0, by0],
      [bx0 + bw, by0],
      [bx0, by0 + bh],
      [bx0 + bw, by0 + bh],
      [bx0 + bw / 2, by0 + bh / 2],
    ]) {
      const [wx, wy] = apply(inv, x, y);
      // Same content point under both frames (accounts for scrolling layers).
      let qx = wx;
      let qy = wy;
      if (la && lb) {
        qx = (wx * la[0] + la[2] - lb[2]) / lb[0];
        qy = (wy * la[1] + la[3] - lb[3]) / lb[1];
      }
      const [x2, y2] = apply(mb, qx, qy);
      const d = Math.hypot(x2 - x, y2 - y);
      if (d > best) best = d;
    }
    // Motion that lives in parameters rather than matrices (accordion, wipes).
    const scale = Math.hypot(ma[0], ma[1]);
    if (a.kind === "img" && b.kind === "img") {
      const sx = scale * (a.loc ? 1 / a.loc[0] : 1);
      if (a.expand && b.expand) best = Math.max(best, Math.abs(a.expand.p - b.expand.p) * a.expand.gap * sx);
      if (a.wipe && b.wipe) best = Math.max(best, Math.abs(a.wipe.x - b.wipe.x) * sx);
    }
    if (a.kind === "chart" && b.kind === "chart") {
      const [x0] = apply(ma, a.tip, 0);
      const [x1] = apply(ma, b.tip, 0);
      best = Math.max(best, Math.abs(x1 - x0));
    }
    return best;
  }

  /** Render the storyboard at time t (seconds). Deterministic. */
  render(t: number) {
    const gl = this.gl;
    if (this.lost) return;
    const W = this.canvas.width;
    const H = this.canvas.height;
    gl.viewport(0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const S = this.quality.shutter;
    const tA = t - S / 2;
    const tB = t + S / 2;
    const fA = buildFrame(tA, this.view);
    const fB = buildFrame(tB, this.view);
    const mapA = new Map(fA.items.map((i) => [i.id, i]));
    const mapB = new Map(fB.items.map((i) => [i.id, i]));
    // Samples per layer: just enough that consecutive sub-frames move < 1.4 device px.
    // Static layers get one sample; only moving ones pay for blur.
    const kMax = Math.max(1, Math.min(this.quality.maxSamples, MAXB - 1));
    const kOf = new Map<string, number>();
    let kAll = 1;
    for (const a of fA.items) {
      if (a.kind !== "img" && a.kind !== "chart") continue;
      const b = mapB.get(a.id);
      const k = b ? Math.max(1, Math.min(kMax, Math.ceil(this.disp(a, b) / 1.4))) : kMax;
      kOf.set(a.id, k);
      if (k > kAll) kAll = k;
    }
    // Uniformly spaced shutter boundaries for each sample count in use (memoised).
    const sets = new Map<number, Map<string, Item>[]>();
    const setFor = (k: number) => {
      let set = sets.get(k);
      if (!set) {
        set = [];
        for (let j = 0; j <= k; j++) {
          set.push(j === 0 ? mapA : j === k ? mapB : new Map(buildFrame(tA + ((tB - tA) * j) / k, this.view).items.map((i) => [i.id, i])));
        }
        sets.set(k, set);
      }
      return set;
    };
    const center = buildFrame(t, this.view);
    const pick = (item: Item) => setFor(kOf.get(item.id) ?? kAll);

    const items = center.items;
    let i = 0;
    while (i < items.length) {
      const g = items[i].group;
      let j = i;
      while (j < items.length && items[j].group === g) j++;
      const ga = g ? (center.groups[g] ?? 1) : 1;
      if (ga > 0.001) {
        if (ga < 0.999) {
          const fbo = this.ensureFbo(W, H);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          for (let q = i; q < j; q++) this.draw(items[q], pick(items[q]));
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.useProgram(this.comp.p);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, fbo.tex);
          gl.uniform1i(this.comp.u.uTex, 0);
          gl.uniform1f(this.comp.u.uAlpha, ga);
          gl.uniform2f(this.comp.u.uCanvas, W, H);
          gl.uniform4f(this.comp.u.uBox, 0, 0, W, H);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else {
          for (let q = i; q < j; q++) this.draw(items[q], pick(items[q]));
        }
      }
      i = j;
    }
  }

  private boxOf(rect: Rect, ms: Mat[], pad = 0): [number, number, number, number] | null {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const m of ms) {
      for (const [x, y] of [
        [rect.x - pad, rect.y - pad],
        [rect.x + rect.w + pad, rect.y - pad],
        [rect.x - pad, rect.y + rect.h + pad],
        [rect.x + rect.w + pad, rect.y + rect.h + pad],
      ]) {
        const [sx, sy] = apply(m, x, y);
        x0 = Math.min(x0, sx);
        y0 = Math.min(y0, sy);
        x1 = Math.max(x1, sx);
        y1 = Math.max(y1, sy);
      }
    }
    const W = this.canvas.width;
    const H = this.canvas.height;
    x0 = Math.max(0, Math.floor(x0) - 2);
    y0 = Math.max(0, Math.floor(y0) - 2);
    x1 = Math.min(W, Math.ceil(x1) + 2);
    y1 = Math.min(H, Math.ceil(y1) + 2);
    if (x1 <= x0 || y1 <= y0) return null;
    return [x0, y0, x1 - x0, y1 - y0];
  }

  private draw(item: Item, maps: Map<string, Item>[]) {
    const gl = this.gl;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const K = maps.length - 1;
    // Per-boundary versions of this item (fall back to the centre copy, faded out).
    const seq = maps.map((m) => m.get(item.id) ?? ({ ...item, alpha: 0 } as Item));
    const ms = seq.map((s) => this.dev(s.m));

    if (item.kind === "img") {
      const tex = this.textures.get(item.tex);
      if (!tex) return;
      const rect = item.rect ?? tex.world;
      // Visible region in window coords: asset rect (unscrolled) ∩ clip.
      const loc = item.loc ?? [1, 1, 0, 0];
      const r = this.winRect(item, rect, loc);
      const winRects = seq.map((s) => this.winRect(item, rect, item.freeze ? loc : (s.kind === "img" && s.loc) || loc));
      let box: [number, number, number, number] | null = null;
      for (let k = 0; k < ms.length; k++) {
        const b = this.boxOf(winRects[k], [ms[k]]);
        if (!b) continue;
        box = box ? union(box, b) : b;
      }
      if (!box || r.w <= 0 || r.h <= 0) return;
      const P = this.img;
      gl.useProgram(P.p);
      const invA = this.bufA;
      const invB = this.bufB;
      const locs = this.bufL;
      const pars = this.bufP;
      for (let k = 0; k <= K; k++) {
        const inv = invert(ms[k]);
        invA.set([inv[0], inv[2], inv[4]], k * 3);
        invB.set([inv[1], inv[3], inv[5]], k * 3);
        const s = (item.freeze ? item : seq[k]) as typeof item;
        const l = s.loc ?? [1, 1, 0, 0];
        locs.set(l, k * 4);
        pars.set([s.alpha, s.expand?.p ?? 1, s.wipe?.x ?? 0, 0], k * 4);
      }
      gl.uniform3fv(P.u.uInvA, invA);
      gl.uniform3fv(P.u.uInvB, invB);
      gl.uniform4fv(P.u.uLoc, locs);
      gl.uniform4fv(P.u.uPar, pars);
      gl.uniform1i(P.u.uK, K);
      gl.uniform4f(P.u.uRect, rect.x, rect.y, rect.w, rect.h);
      const c: Clip | undefined = item.clip;
      gl.uniform4f(P.u.uClip, c?.x ?? 0, c?.y ?? 0, c?.w ?? 0, c?.h ?? 0);
      gl.uniform1f(P.u.uClipR, c ? c.r : -1);
      gl.uniform3f(P.u.uExpand, item.expand?.split ?? 0, item.expand?.gap ?? 0, item.expand ? 1 : 0);
      gl.uniform2f(P.u.uWipe, item.wipe ? 1 : 0, item.wipe?.soft ?? 1);
      gl.uniform4f(P.u.uTint, item.tint?.[0] ?? 0, item.tint?.[1] ?? 0, item.tint?.[2] ?? 0, item.tint ? 1 : 0);
      gl.uniform1f(P.u.uFeather, item.feather ?? 0);
      gl.uniform2f(P.u.uCanvas, W, H);
      gl.uniform4f(P.u.uBox, box[0], box[1], box[2], box[3]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex.tex);
      gl.uniform1i(P.u.uTex, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    if (item.kind === "chart") {
      const box = this.boxOf(intersect(CHART_PLOT, item.clip), ms);
      if (!box) return;
      const P = this.chart;
      gl.useProgram(P.p);
      const invA = this.bufA;
      const invB = this.bufB;
      const pars = this.bufP;
      let maxPxw = 0;
      for (let k = 0; k <= K; k++) {
        const inv = invert(ms[k]);
        invA.set([inv[0], inv[2], inv[4]], k * 3);
        invB.set([inv[1], inv[3], inv[5]], k * 3);
        maxPxw = Math.max(maxPxw, Math.hypot(inv[0], inv[1]));
        const s = seq[k] as typeof item;
        pars.set([s.alpha, s.tip, s.dot, 0], k * 4);
      }
      gl.uniform3fv(P.u.uInvA, invA);
      gl.uniform3fv(P.u.uInvB, invB);
      gl.uniform4fv(P.u.uPar, pars);
      gl.uniform1i(P.u.uK, K);
      gl.uniform1i(P.u.uM, Math.min(16, Math.ceil((1.25 + 2 * maxPxw) / LINE_DX) + 1));
      gl.uniform1i(P.u.uN, LINE_N);
      gl.uniform1f(P.u.uX0, LINE_X0);
      gl.uniform1f(P.u.uDX, LINE_DX);
      gl.uniform1f(P.u.uTop, LINE_TOP);
      gl.uniform1f(P.u.uBase, LINE_BASE);
      gl.uniform4f(P.u.uClip, item.clip.x, item.clip.y, item.clip.w, item.clip.h);
      gl.uniform1f(P.u.uClipR, item.clip.r);
      gl.uniform2f(P.u.uCanvas, W, H);
      gl.uniform4f(P.u.uBox, box[0], box[1], box[2], box[3]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
      gl.uniform1i(P.u.uLine, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    // Shapes: single-sample (they are soft by nature).
    const m = this.dev(item.m);
    let bound: Rect;
    if (item.kind === "shadow") {
      const p = item.sigma * 3 + Math.abs(item.dy);
      bound = { x: item.rect.x - p, y: item.rect.y - p, w: item.rect.w + 2 * p, h: item.rect.h + 2 * p };
    } else if (item.kind === "glow") {
      bound = { x: item.x - item.rx * 2, y: item.y - item.ry * 2, w: item.rx * 4, h: item.ry * 4 };
    } else {
      const p = item.r + item.width + 2;
      bound = { x: item.x - p, y: item.y - p, w: 2 * p, h: 2 * p };
    }
    const box = this.boxOf(bound, [m]);
    if (!box || item.alpha <= 0) return;
    const P = this.shape;
    gl.useProgram(P.p);
    const inv = invert(m);
    gl.uniform3f(P.u.uA, inv[0], inv[2], inv[4]);
    gl.uniform3f(P.u.uB, inv[1], inv[3], inv[5]);
    gl.uniform2f(P.u.uCanvas, W, H);
    gl.uniform4f(P.u.uBox, box[0], box[1], box[2], box[3]);
    if (item.kind === "shadow") {
      gl.uniform1i(P.u.uMode, 0);
      gl.uniform4f(P.u.uRect, item.rect.x, item.rect.y + item.dy, item.rect.w, item.rect.h);
      gl.uniform1f(P.u.uR, item.r);
      gl.uniform1f(P.u.uSigma, item.sigma);
      gl.uniform4f(P.u.uColor, 15 / 255, 23 / 255, 42 / 255, item.alpha);
    } else if (item.kind === "glow") {
      gl.uniform1i(P.u.uMode, 1);
      gl.uniform4f(P.u.uShape, item.x, item.y, item.rx, item.ry);
      gl.uniform4f(P.u.uColor, item.color[0] / 255, item.color[1] / 255, item.color[2] / 255, item.alpha);
    } else {
      gl.uniform1i(P.u.uMode, 2);
      gl.uniform4f(P.u.uShape, item.x, item.y, item.r, item.width);
      gl.uniform4f(P.u.uColor, item.color[0] / 255, item.color[1] / 255, item.color[2] / 255, item.alpha);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    const gl = this.gl;
    for (const t of this.textures.values()) gl.deleteTexture(t.tex);
    this.textures.clear();
    gl.deleteTexture(this.lineTex);
    if (this.fbo) {
      gl.deleteFramebuffer(this.fbo.fb);
      gl.deleteTexture(this.fbo.tex);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

function intersect(a: Rect, b: { x: number; y: number; w: number; h: number }): Rect {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

function union(a: [number, number, number, number], b: [number, number, number, number]): [number, number, number, number] {
  const x0 = Math.min(a[0], b[0]);
  const y0 = Math.min(a[1], b[1]);
  const x1 = Math.max(a[0] + a[2], b[0] + b[2]);
  const y1 = Math.max(a[1] + a[3], b[1] + b[3]);
  return [x0, y0, x1 - x0, y1 - y0];
}
