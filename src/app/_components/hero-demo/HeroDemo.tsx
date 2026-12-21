"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { EASE, clamp, easeOutBack, easeOutCubic, lerp, prog } from "./math";

type Mode = "loading" | "playing" | "paused" | "ended" | "static";

type Engine = {
  play: () => void;
  pause: () => void;
  replay: () => void;
};

type Caption = { t0: number; t1: number; text: string };
type Span = { t0: number; t1: number };

// Mirrors timeline.ts so the static shell can render before the engine chunk loads.
const LEAD_IN = 0.35;
/** Phone entrance used for the static (no-animation) state: any span works since t = ∞. */
const PHONE_STATIC: Span = { t0: 0, t1: 0.76 };

declare global {
  interface Window {
    __heroDemo?: { ready: Promise<void>; seek: (t: number) => void; duration: number };
  }
}

export default function HeroDemo() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const restRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const capTextRef = useRef<HTMLSpanElement>(null);
  const chipARef = useRef<HTMLDivElement>(null);
  const chipBRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [mode, setMode] = useState<Mode>("loading");

  /** Drive the DOM overlays (caption chip, resting phone) from the same clock. */
  const applyDom = useCallback(
    (t: number, captions: Caption[], phone: Span, lastCap: { i: number }) => {
      const cap = capRef.current;
      const capText = capTextRef.current;
      if (cap && capText) {
        const i = captions.findIndex((c) => t >= c.t0 && t < c.t1);
        if (i !== lastCap.i && i >= 0) capText.textContent = captions[i].text;
        lastCap.i = i;
        let a = 0;
        let y = 10;
        if (i >= 0) {
          const c = captions[i];
          const u = prog(t, c.t0, c.t0 + 0.32);
          a = EASE.move(u) * (1 - prog(t, c.t1 - 0.18, c.t1));
          y = (1 - easeOutCubic(u)) * 10;
        }
        cap.style.opacity = a.toFixed(3);
        cap.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }
      const rest = restRef.current;
      if (rest) {
        // Offsets below were authored against a 0.76 s entrance; keep them proportional.
        const s = (phone.t1 - phone.t0) / 0.76;
        const u = t < 0 ? 1 - prog(t, -LEAD_IN, -LEAD_IN * 0.3) : EASE.arrive(prog(t, phone.t0, phone.t1));
        rest.style.opacity = clamp(t < 0 ? u : prog(t, phone.t0, phone.t0 + 0.3 * s)).toFixed(3);
        rest.style.transform = `translate3d(0, ${((1 - u) * 46).toFixed(2)}px, 0) scale(${lerp(0.94, 1, u).toFixed(4)})`;
        rest.style.visibility = u > 0.001 ? "visible" : "hidden";
        const chips = [chipARef.current, chipBRef.current];
        chips.forEach((chip, k) => {
          if (!chip) return;
          const cu = t < 0 ? u : prog(t, phone.t0 + (0.28 + k * 0.12) * s, phone.t0 + (0.7 + k * 0.12) * s);
          chip.style.opacity = clamp(cu * 1.4).toFixed(3);
          chip.style.transform = `translate3d(0, ${((1 - easeOutBack(cu, 1.3)) * 12).toFixed(2)}px, 0) scale(${lerp(0.9, 1, easeOutBack(cu, 1.3)).toFixed(4)})`;
        });
      }
    },
    [],
  );

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let disposed = false;
    const params = new URLSearchParams(window.location.search);
    const record = params.has("heroRecord");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const lastCap = { i: -2 };
    const rest = (captions: Caption[] = []) => {
      applyDom(Infinity, captions, PHONE_STATIC, lastCap);
      if (posterRef.current) posterRef.current.style.display = "none";
      canvas.style.visibility = "hidden";
    };
    if (!record && (reduce || saveData)) {
      rest();
      setMode("static");
      return;
    }

    let cleanup = () => {};
    (async () => {
      const [{ HeroRenderer }, tl] = await Promise.all([import("./renderer"), import("./timeline")]);
      if (disposed) return;
      if (!HeroRenderer.supported()) {
        rest();
        setMode("static");
        return;
      }
      let renderer: InstanceType<typeof HeroRenderer>;
      try {
        renderer = new HeroRenderer(canvas, { preserve: record });
      } catch {
        rest();
        setMode("static");
        return;
      }
      const { DURATION, CAPTIONS, PHONE_IN } = tl;
      let level = 0;
      const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
      const dprFor = (lv: number) => (record ? window.devicePixelRatio || 1 : lv === 0 ? baseDpr : lv === 1 ? baseDpr * 0.82 : 1);
      const fit = () => {
        const r = root.getBoundingClientRect();
        renderer.resize(r.width, r.height, dprFor(level));
      };
      fit();
      renderer.quality = record ? { maxSamples: 40, shutter: 1 / 60 } : { maxSamples: 24, shutter: 1 / 60 };

      const devW = root.getBoundingClientRect().width * dprFor(0);
      const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      const set = record || (devW >= 1400 && mem >= 4 && renderer.maxTextureSize >= 8192) ? "hd" : "sd";
      try {
        await renderer.load(set);
      } catch {
        if (!disposed) {
          rest(CAPTIONS);
          setMode("static");
        }
        return;
      }
      if (disposed) {
        renderer.dispose();
        return;
      }

      let t = 0;
      let last = 0;
      let raf = 0;
      let running = false;
      let ended = false;
      let userPaused = false;
      let inView = true;
      let shown = false;
      let frames = 0;
      let acc = 0;

      const draw = () => {
        renderer.render(t);
        applyDom(t, CAPTIONS, PHONE_IN, lastCap);
        if (!shown) {
          shown = true;
          if (posterRef.current) posterRef.current.style.display = "none";
        }
      };
      const loop = (now: number) => {
        if (!running) return;
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        t = Math.min(DURATION, t + dt);
        draw();
        // Adaptive quality: if frames run long, trade samples, then resolution.
        if (dt > 0) {
          frames++;
          acc += dt;
          if (frames >= 30) {
            const avg = acc / frames;
            frames = 0;
            acc = 0;
            if (avg > 0.026 && level < 2) {
              level++;
              renderer.quality = { maxSamples: level === 1 ? 12 : 8, shutter: 1 / 60 };
              fit();
            }
          }
        }
        if (t >= DURATION) {
          running = false;
          ended = true;
          setMode("ended");
          return;
        }
        raf = requestAnimationFrame(loop);
      };
      const start = () => {
        if (running || ended || userPaused || !inView || document.hidden) return;
        running = true;
        last = 0;
        setMode("playing");
        raf = requestAnimationFrame(loop);
      };
      const stop = () => {
        running = false;
        cancelAnimationFrame(raf);
      };

      engineRef.current = {
        play: () => {
          userPaused = false;
          start();
        },
        pause: () => {
          userPaused = true;
          stop();
          setMode("paused");
        },
        replay: () => {
          stop();
          ended = false;
          userPaused = false;
          t = -LEAD_IN;
          canvas.style.visibility = "visible";
          start();
        },
      };

      if (record) {
        window.__heroDemo = {
          ready: Promise.resolve(),
          duration: DURATION,
          seek: (time: number) => {
            t = time;
            draw();
          },
        };
        setMode("paused");
        return;
      }

      const io = new IntersectionObserver(
        ([e]) => {
          inView = e.isIntersecting;
          if (inView) start();
          else if (running) {
            stop();
          }
        },
        { threshold: 0.2 },
      );
      io.observe(root);
      const onVis = () => {
        if (document.hidden) stop();
        else start();
      };
      document.addEventListener("visibilitychange", onVis);
      const ro = new ResizeObserver(() => {
        fit();
        if (!running) draw();
      });
      ro.observe(root);
      draw();
      start();

      cleanup = () => {
        stop();
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
      engineRef.current = null;
    };
  }, [applyDom]);

  const onControl = () => {
    const e = engineRef.current;
    if (!e) return;
    if (mode === "playing") e.pause();
    else if (mode === "paused") e.play();
    else e.replay();
  };

  const controlLabel = mode === "playing" ? "Pause product demo" : mode === "paused" ? "Play product demo" : "Replay product demo";

  return (
    <div
      ref={rootRef}
      className="hero-demo"
      role="img"
      aria-label="Product demo: a learner opens the Countries lesson in Signpost, the hand-tracking models load, the word PERU is fingerspelled with each letter turning green, the lesson awards 962 XP, and the progress chart climbs to 12,802 XP."
    >
      <div className="hero-demo__backdrop" aria-hidden="true" />

      <div ref={posterRef} className="hero-demo__poster" aria-hidden="true">
        <Image
          src="/hero-demo/learn-poster-2160.webp"
          alt=""
          width={2160}
          height={1350}
          priority
          sizes="(max-width: 1023px) 92vw, 60vw"
          unoptimized
        />
      </div>

      <canvas ref={canvasRef} className="hero-demo__canvas" aria-hidden="true" />

      <div ref={restRef} className="hero-demo__rest" aria-hidden="true" style={{ opacity: 0, visibility: "hidden" }}>
        <div className="hero-demo__phone">
          <Image
            src="/demo-ss.png"
            alt=""
            width={1857}
            height={3096}
            sizes="(max-width: 1023px) 60vw, 28vw"
            className="h-full w-auto drop-shadow-[0_30px_60px_rgba(2,6,23,0.35)]"
          />
          <div ref={chipARef} className="hero-demo__chip hero-demo__chip--a">
            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[0.7rem] text-slate-500">Sign feedback</div>
              <div className="text-sm font-semibold tabular-nums text-slate-900">
                &lt;500&nbsp;ms <span className="font-medium text-slate-500">live</span>
              </div>
            </div>
          </div>
          <div ref={chipBRef} className="hero-demo__chip hero-demo__chip--b">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M2.5 7.5L5.5 10.5L11.5 4" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="text-[0.7rem] text-slate-500">Sign detected</div>
              <div className="text-sm font-semibold text-slate-900">Letter A</div>
            </div>
          </div>
        </div>
      </div>

      <div ref={capRef} className="hero-demo__caption" aria-hidden="true" style={{ opacity: 0 }}>
        <span className="hero-demo__caption-dot" />
        <span ref={capTextRef} />
      </div>

      {mode !== "loading" && mode !== "static" ? (
        <button type="button" className="hero-demo__control" onClick={onControl} aria-label={controlLabel}>
          {mode === "playing" ? (
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
            </svg>
          ) : mode === "paused" ? (
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M4.5 2.8v10.4c0 .6.7 1 1.2.6l8-5.2a.7.7 0 0 0 0-1.2l-8-5.2c-.5-.4-1.2 0-1.2.6Z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path
                d="M13 8a5 5 0 1 1-1.46-3.54M13 2.5v3h-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <span>{mode === "playing" ? "Pause" : mode === "paused" ? "Play" : "Replay"}</span>
        </button>
      ) : null}
    </div>
  );
}
