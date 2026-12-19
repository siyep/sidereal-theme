import { memo, useEffect, useLayoutEffect, useRef } from "react";
import { atlas, distance, kindLabel, type Target } from "./catalog";

type Pen = CanvasRenderingContext2D;

function rng(id: string) {
  let x = 37;
  for (const ch of id) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function glow(
  c: Pen,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color + "66");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.globalAlpha = a;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function sparkle(
  c: Pen,
  x: number,
  y: number,
  s: number,
  color: string,
  a: number,
) {
  glow(c, x, y, s * 2.2, color, a * 0.55);
  c.fillStyle = color;
  c.globalAlpha = a;
  c.fillRect(x - s, y - 0.5, s * 2, 1);
  c.fillRect(x - 0.5, y - s, 1, s * 2);
}

// Static Milky Way base disk + luminance-breathing highlight map (no mechanical spin).
function paintMilky(arms: Pen, breath: Pen, night: boolean) {
  const r = rng("Galactic Centre v3"),
    gold = night ? "#ffc174" : "#964f18",
    white = night ? "#fff5df" : "#5e2908",
    blue = night ? "#90d8ff" : "#15587c",
    rose = night ? "#f58da8" : "#9e3758",
    dust = night ? "#0e0c0d" : "#dfd4be";
  arms.translate(240, 240);
  breath.translate(240, 240);

  glow(arms, 0, 0, 224, blue, night ? 0.22 : 0.16);
  for (let i = 0; i < 22000; i++) {
    const arm = i % 4,
      pri = arm < 2;
    const d = 18 + r() ** 1.22 * 214;
    const a =
      (arm * Math.PI) / 2 -
      3.55 * Math.log(d / 42) +
      (r() + r() + r() - 1.5) * ((pri ? 0.17 : 0.24) + 10 / d) +
      (i % 9 === 0 ? r() * 6.28 : 0);
    const x = d * Math.cos(a),
      y = d * Math.sin(a),
      v = Math.max(0, 1 - d / 238);
    const col =
      d < 56
        ? gold
        : i % 29 === 0 && d > 65
          ? rose
          : i % 7 === 0
            ? white
            : i % 15 === 0
              ? gold
              : blue;
    if (i % 48 === 0) {
      glow(arms, x, y, 7 + 12 * r(), col, (pri ? 0.34 : 0.22) * v);
      if (i % 96 === 0 && d > 34)
        glow(
          breath,
          x,
          y,
          14 + 20 * r(),
          i % 192 === 0 ? gold : blue,
          (pri ? 0.56 : 0.32) * v,
        );
    }
    arms.fillStyle = col;
    arms.globalAlpha = (0.2 + 0.78 * r()) * Math.sqrt(v) * (pri ? 1 : 0.8);
    const s = 0.55 + r() ** 5 * 2.4;
    arms.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 160; i++) {
    const d = 34 + r() * 145;
    const a =
      (i % 2) * Math.PI - 3.55 * Math.log(d / 42) + 0.16 + (r() - 0.5) * 0.14;
    glow(
      arms,
      d * Math.cos(a),
      d * Math.sin(a),
      8 + r() * 10,
      dust,
      night ? 0.26 : 0.16,
    );
  }
  for (const [ctx, ga, wa] of [
    [arms, 0.88, 0.96],
    [breath, 0.85, 0.9],
  ] as const) {
    ctx.save();
    ctx.rotate(-0.42);
    ctx.scale(1, 0.36);
    glow(ctx, 0, 0, 108, gold, ga);
    glow(ctx, 0, 0, 62, white, wa);
    ctx.restore();
  }
  glow(arms, 0, 0, 62, gold, 0.78);
  glow(arms, 0, 0, 26, white, 0.96);
  glow(breath, 0, 0, 170, blue, night ? 0.26 : 0.16);
}

// Procedural 64-object celestial plate: base (static structure) + fx (type-specific dynamic highlight layer).
function galaxy(base: Pen, fx: Pen, target: Target, night: boolean) {
  const e = atlas[target];
  if (!e) return;
  const rnd = rng(e.id + ":" + e.alt),
    tau = Math.PI * 2,
    st = e.style,
    both = (fn: (c: Pen) => void) => {
      fn(base);
      fn(fx);
    };
  const gold = night ? "#ffc78f" : "#89450d",
    ice = night ? "#90d5ff" : "#135574",
    white = night ? "#fff8df" : "#442a18",
    rose = night ? "#ff7c9c" : "#ad3356",
    mint = night ? "#89e0c8" : "#1d6b58",
    dark = night ? "#140e12" : "#5a3a24";

  both((c) => c.translate(100, 100));
  for (let i = 0; i < 180; i++) {
    base.fillStyle = i % 3 ? white : ice;
    base.globalAlpha = rnd() * 0.62;
    base.fillRect(rnd() * 200 - 100, rnd() * 200 - 100, 1, 1);
  }
  const rot = ((90 - (e.pa ?? 90)) * Math.PI) / 180;
  both((c) => c.rotate(rot));
  const ratio = Math.max(0.16, Math.min(1, e.minor ? e.minor / e.major : 1));

  // 1. NEBULAE (o=orion, p=pillars, q=crab, r=cloud, t=trifid, u=bipole, v=ringn)
  if (e.kind === "n") {
    if (st === "v") {
      both((c) => (c.save(), c.scale(1, Math.max(0.72, ratio))));
      glow(base, 0, 0, 82, ice, 0.34);
      for (let i = 0; i < 400; i++) {
        const a = rnd() * tau,
          rr = 34 + (rnd() + rnd() - 1) * 14,
          col = rr > 40 ? rose : rr > 32 ? gold : mint,
          x = Math.cos(a) * rr,
          y = Math.sin(a) * rr;
        glow(base, x, y, 6 + rnd() * 10, col, 0.14 + rnd() * 0.16);
        if (i % 7 === 0) glow(fx, x, y, 10 + rnd() * 12, col, 0.38);
      }
      glow(base, 0, 0, 26, night ? "#131722" : "#e7dcc8", 0.52);
      if (e.id === "M97") {
        glow(base, -13, -4, 11, dark, 0.72);
        glow(base, 13, 4, 11, dark, 0.72);
      }
      glow(base, 0, 0, 6, white, 0.95);
      sparkle(fx, 0, 0, 5, white, 0.95);
      both((c) => c.restore());
    } else if (st === "u") {
      glow(base, 0, 0, 88, mint, 0.28);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 150; i++) {
          const x = s * (16 + rnd() * 44) + (rnd() - 0.5) * 18,
            y = (rnd() + rnd() - 1) * (24 + Math.abs(x) * 0.55),
            col = i % 3 === 0 ? rose : i % 2 ? mint : ice;
          glow(base, x, y, 8 + rnd() * 15, col, 0.12 + rnd() * 0.14);
          if (i % 6 === 0) glow(fx, x, y, 13 + rnd() * 14, col, 0.34);
        }
      }
      glow(base, 0, 0, 14, ice, 0.65);
      glow(base, 0, 0, 5, white, 0.96);
      sparkle(fx, 0, 0, 5, white, 0.92);
    } else if (st === "q") {
      both((c) => (c.save(), c.scale(1, Math.max(0.58, ratio))));
      glow(base, 0, 0, 74, ice, 0.62);
      glow(fx, 0, 0, 54, ice, 0.5);
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * tau + (rnd() - 0.5) * 0.25;
        for (let s = 10; s < 68; s += 7) {
          const j = (rnd() - 0.5) * 11,
            x = Math.cos(a) * s + j,
            y = Math.sin(a) * s - j,
            col = s > 40 ? rose : gold;
          glow(base, x, y, 4 + rnd() * 6, col, 0.22);
          if (i % 2 === 0 && s > 20) glow(fx, x, y, 6 + rnd() * 6, col, 0.3);
        }
      }
      glow(base, 0, 0, 9, white, 0.9);
      sparkle(fx, 0, 0, 6, white, 0.95);
      both((c) => c.restore());
    } else {
      base.save();
      base.scale(1, st === "p" ? Math.max(0.35, ratio) : 1);
      glow(base, 0, 0, 98, st === "t" ? rose : ice, 0.54);
      base.restore();
      for (let i = 0; i < 450; i++) {
        let x = (rnd() + rnd() - 1) * 86,
          y = (rnd() + rnd() - 1) * 82,
          col = i % 3 === 0 ? ice : i % 3 === 1 ? rose : gold;
        if (st === "o") {
          const tt = x * 0.08,
            edge =
              9 * Math.sin(tt) + 6 * Math.cos(tt * 2) + Math.abs(x) * 0.48 - 18;
          y = y * ratio * 0.58 + edge;
          col = y > edge + 9 ? rose : ice;
        } else if (st === "p")
          col = y < Math.sin(x * 0.08) * 18 - 12 ? ice : gold;
        else if (st === "t") col = y < -8 ? ice : i % 3 ? rose : gold;
        glow(base, x, y, rnd() * 20 + 4, col, 0.07 + rnd() * 0.13);
        if (i % 8 === 0) glow(fx, x, y, 12 + rnd() * 16, col, 0.34);
      }
      if (st === "p") {
        for (const [px, py, pw] of [
          [-28, -48, 14],
          [-2, -20, 11],
          [22, -4, 9],
        ]) {
          for (let i = 0; i < 65; i++) {
            const d = rnd() * (56 - py),
              u = px + d * 0.25;
            glow(base, u - pw * 0.68, py + d, pw, gold, 0.48);
            glow(
              base,
              u + rnd() * 5,
              py + d,
              pw,
              night ? "#20191c" : "#5a3627",
              0.82,
            );
          }
          glow(base, px, py, pw * 0.65, white, 0.82);
          glow(fx, px - pw * 0.5, py + 8, pw * 1.1, gold, 0.62);
        }
      } else if (st === "o") {
        for (let i = 0; i < 42; i++) {
          const yy = rnd() * 48;
          glow(
            base,
            12 + yy * 0.46 + rnd() * 5,
            -9 - yy,
            4 + yy * 0.28,
            night ? "#120f1d" : "#e9d9bc",
            0.78,
          );
        }
        glow(base, 0, 0, 32, ice, 0.84);
        for (const [tx, ty] of [
          [-4, -5],
          [4, -3],
          [-6, 4],
          [6, 7],
        ]) {
          glow(base, tx, ty, 5, white, 1);
          sparkle(fx, tx, ty, 5, white, 0.9);
        }
      } else if (st === "t") {
        for (const ang of [0.35, 2.45, 4.55])
          for (let s = 2; s < 58; s += 4)
            glow(
              base,
              Math.cos(ang) * s,
              12 + Math.sin(ang) * s,
              5.5,
              dark,
              0.78,
            );
        glow(base, 0, 12, 14, white, 0.72);
        sparkle(fx, 0, 12, 6, white, 0.9);
      } else {
        for (let i = 0; i < 32; i++) {
          const x = (rnd() - 0.5) * 84;
          glow(
            base,
            x,
            Math.sin(x * 0.06) * 14,
            8 + rnd() * 8,
            dark,
            night ? 0.5 : 0.34,
          );
        }
        glow(base, 0, 0, 22, white, 0.55);
      }
    }
    base.fillStyle = white;
    for (let j = 0; j < 120; j++) {
      base.globalAlpha = rnd() * 0.88;
      base.fillRect(
        (rnd() + rnd() - 1) * 86,
        (rnd() + rnd() - 1) * 76,
        1.2,
        1.2,
      );
    }
    return;
  }

  // 2. STAR CLUSTERS (m=glob, n=open)
  if (e.kind === "c") {
    const open = st === "n";
    glow(base, 0, 0, open ? 78 : 74, open ? ice : gold, open ? 0.24 : 0.44);
    for (let i = 0; i < (open ? 380 : 2900); i++) {
      const r = rnd() ** (open ? 0.72 : 2.15) * (open ? 88 : 92),
        a = rnd() * tau,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      const col = open
        ? i % 5 === 0
          ? gold
          : i % 2
            ? ice
            : white
        : r < 22
          ? white
          : i % 9 === 0
            ? ice
            : gold;
      if (open && i < 16) {
        glow(base, x, y, 10 + rnd() * 12, ice, 0.5);
        glow(base, x, y, 4.5, white, 0.96);
        if (e.id === "M45")
          glow(base, x + 8, y + 4, 18 + rnd() * 14, ice, 0.18);
        sparkle(fx, x, y, 5 + rnd() * 4, i % 3 ? white : ice, 0.96);
      } else {
        if (!open && i % 44 === 0) glow(base, x, y, 7, col, 0.22);
        base.fillStyle = col;
        base.globalAlpha = (1 - r / 102) * (0.28 + rnd() * 0.72);
        const s = 0.55 + rnd() ** 4 * (open ? 2.5 : 2.1);
        base.fillRect(x, y, s, s);
        if (!open && i < 24)
          sparkle(fx, x, y, 3.5 + rnd() * 3.5, i % 4 ? white : gold, 0.92);
      }
    }
    if (!open) {
      glow(base, 0, 0, 34, gold, 0.78);
      glow(base, 0, 0, 15, white, 0.96);
      glow(fx, 0, 0, 26, white, 0.55);
    }
    return;
  }

  // 3. ELLIPTICAL GALAXIES (i=jet, j=halo, k=compact, l=dust, d=comp)
  if (e.kind === "e") {
    const cmp = st === "k",
      ry = Math.max(0.56, ratio);
    both((c) => (c.save(), c.scale(1, ry)));
    glow(base, 0, 0, cmp ? 74 : 96, gold, 0.42);
    for (let i = 0; i < 2800; i++) {
      const r = rnd() ** (cmp ? 2.3 : 1.95) * (cmp ? 74 : 92),
        a = rnd() * tau,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      if (i % 55 === 0) glow(base, x, y, 9, gold, 0.15);
      base.fillStyle = i % 5 === 0 ? white : gold;
      base.globalAlpha = (1 - r / 98) * (0.2 + rnd() * 0.68);
      const s = 0.5 + rnd() ** 4 * 1.6;
      base.fillRect(x, y, s, s);
    }
    glow(base, 0, 0, cmp ? 38 : 48, gold, 0.86);
    glow(base, 0, 0, cmp ? 18 : 22, white, 0.98);
    glow(fx, 0, 0, cmp ? 66 : 86, gold, 0.68);
    glow(fx, 0, 0, cmp ? 28 : 34, white, 0.78);
    both((c) => c.restore());
    if (st === "i") {
      for (let i = 0; i < 44; i++) {
        glow(base, i * 1.5, i * 0.44, 2.8 + i * 0.03, ice, 0.3 + rnd() * 0.5);
        if (i % 3 === 0) glow(fx, i * 1.5, i * 0.44, 4.5, ice, 0.85);
      }
    } else if (st === "l") {
      for (let i = -72; i <= 72; i += 4)
        glow(base, i, Math.sin(i * 0.04) * 6, 9, dark, 0.86);
    } else if (st === "d") {
      glow(base, 48, -32, 20, ice, 0.56);
      glow(base, 48, -32, 8, white, 0.85);
      glow(fx, 48, -32, 18, ice, 0.5);
    }
    return;
  }

  // 4. SPIRAL GALAXIES (a=tilt, b=loose, c=bar, d=comp, e=edge, f=eye, g=floc, h=ring)
  const sy = st === "e" ? Math.min(0.32, ratio) : Math.max(0.34, ratio);
  both((c) => (c.save(), c.scale(1, sy)));
  glow(base, 0, 0, 96, st === "e" ? gold : ice, 0.44);
  const radius = st === "d" ? 74 : 92,
    arms = st === "g" ? 4 : 2,
    tight = st === "b" ? 2.8 : st === "g" ? 4.1 : 3.5,
    scatter = st === "b" ? 1.15 : st === "g" ? 0.9 : 0.52;

  for (let i = 0; i < 3800; i++) {
    const r = rnd() ** 1.16 * radius;
    let t = rnd() * tau;
    if (st === "h" && i % 3 === 0) {
      const rr = 34 + (rnd() - 0.5) * 10,
        x = Math.cos(t) * rr,
        y = Math.sin(t) * rr;
      base.fillStyle = i % 2 ? ice : white;
      base.globalAlpha = 0.45 + rnd() * 0.45;
      base.fillRect(x, y, 1.1, 1.1);
      if (i % 36 === 0) glow(fx, x, y, 11, ice, 0.55);
      continue;
    }
    if (i % 5 !== 0)
      t =
        ((i % arms) * tau) / arms -
        tight * Math.log(1 + r / 20) +
        (rnd() + rnd() - 1) * scatter;
    const x = Math.cos(t) * r,
      y = Math.sin(t) * r,
      col =
        r < 17
          ? gold
          : (st === "b" || st === "g") && i % 16 === 0
            ? rose
            : i % 4
              ? ice
              : white;
    if (i % 38 === 0) glow(base, x, y, 8.5, col, 0.17);
    if (i % 64 === 0 && r > 18) glow(fx, x, y, 10 + rnd() * 8, col, 0.58);
    base.fillStyle = i % 6 ? col : white;
    base.globalAlpha = (1 - r / 102) * (0.24 + rnd() * 0.74);
    const size = 0.48 + rnd() ** 4 * 1.75;
    base.fillRect(x, y, size, size);
  }
  if (st === "c") {
    both((c) => {
      c.save();
      c.rotate(-0.35);
      c.scale(1, 0.24);
      glow(c, 0, 0, 44, gold, 0.85);
      glow(c, 0, 0, 26, white, 0.85);
      c.restore();
    });
  }
  both((c) => c.restore());

  glow(base, 0, 0, st === "e" ? 54 : 34, gold, 0.88);
  glow(base, 0, 0, st === "e" ? 26 : 15, white, 0.98);
  glow(fx, 0, 0, st === "e" ? 48 : 30, gold, 0.68);
  if (st === "e") {
    base.save();
    base.scale(1, 0.095);
    glow(base, 0, -24, 94, white, 0.92);
    glow(base, 0, 28, 94, dark, 0.96);
    base.restore();
    fx.save();
    fx.scale(1, 0.12);
    glow(fx, 0, -20, 92, white, 0.72);
    fx.restore();
  } else if (st === "d") {
    glow(base, -54, -38, 25, gold, 0.92);
    glow(base, -54, -38, 10, white, 0.98);
    glow(fx, -54, -38, 24, gold, 0.62);
  } else if (st === "f") {
    for (let i = -32; i <= 32; i += 4)
      glow(base, i, -12 + (i * i) / 260, 7, dark, 0.78);
  }
}

function track(el: HTMLElement, onChange?: (visible: boolean) => void) {
  let last = false;
  const setVis = (v: boolean) => {
    el.toggleAttribute("data-visible", v);
    if (v !== last) {
      last = v;
      onChange?.(v);
    }
  };
  // Synchronously check initial viewport intersection so above-the-fold animations start immediately.
  const rect = el.getBoundingClientRect();
  if (rect.width > 0 && rect.bottom >= 0 && rect.top <= innerHeight)
    setVis(true);
  const io = new IntersectionObserver((entries) => {
    setVis(entries[entries.length - 1].isIntersecting);
  });
  io.observe(el);
  return () => io.disconnect();
}

export const Lens = memo(function Lens({
  kind: target,
  night,
  eco,
}: {
  kind: Target;
  night: boolean;
  eco: boolean;
}) {
  const baseRef = useRef<HTMLCanvasElement>(null),
    fxRef = useRef<HTMLCanvasElement>(null);
  const e = atlas[target];
  let ph = 0;
  if (e) {
    for (let i = 0; i < e.id.length; i++) ph = ph * 31 + e.id.charCodeAt(i);
    ph = -((ph % 13) * 0.85);
  }
  useLayoutEffect(() => {
    const bEl = baseRef.current!,
      fEl = fxRef.current!;
    let painted = false;
    return track(bEl.parentElement!, (visible) => {
      if (!visible || painted) return;
      const sz = Math.round(142 * Math.min(devicePixelRatio, 1.5));
      bEl.width = bEl.height = fEl.width = fEl.height = sz;
      const bc = bEl.getContext("2d"),
        fc = fEl.getContext("2d");
      if (bc && fc) {
        bc.scale(sz / 200, sz / 200);
        fc.scale(sz / 200, sz / 200);
        galaxy(bc, fc, target, night);
      }
      painted = true;
    });
  }, [target, night]);
  return (
    <div
      className="lens"
      data-k={e?.kind || "s"}
      data-s={e?.style || "tilt"}
      data-still={eco || undefined}
      style={{ ["--d" as string]: ph.toFixed(2) + "s" }}
      title={
        e
          ? `${e.id} ${e.name} · ${kindLabel[e.kind]} · ${distance(e.id)} · Stellarium / OpenNGC`
          : undefined
      }
    >
      <canvas ref={baseRef} className="base" aria-hidden="true" />
      <canvas ref={fxRef} className="fx" aria-hidden="true" />
      {!eco && <i />}
    </div>
  );
});

// Four spatial frequencies on an offscreen plate. Backdrop is independent of the live starstream canvas.
export function expose(c: Pen, w: number, h: number, night: boolean) {
  const u = rng("sidereal:exposure");
  const colors = night
    ? ["#8cd4dc", "#f7bc74", "#fff5d8"]
    : ["#2e5e70", "#9f5e21", "#623714"];
  c.fillStyle = night ? "#100f10" : "#ebe4d4";
  c.fillRect(0, 0, w, h);
  const a = document.createElement("canvas");
  a.width = Math.round(w * 0.6);
  a.height = Math.round(h * 0.6);
  const b = a.getContext("2d")!,
    pixels = b.createImageData(a.width, a.height),
    f = pixels.data;
  const field = Float32Array.from({ length: 65536 }, () => u());
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      dx = x - i,
      dy = y - j,
      k = (i + j * 256) & 65535;
    return (
      (field[k] * (1 - dx) + field[(k + 1) & 65535] * dx) * (1 - dy) +
      (field[(k + 256) & 65535] * (1 - dx) + field[(k + 257) & 65535] * dx) * dy
    );
  }
  for (let j = 0; j < a.height; j++)
    for (let i = 0; i < a.width; i++) {
      const x = i / a.width,
        y = j / a.height,
        p = x * 11,
        q = y * 2;
      const n =
        noise(p, q) * 0.46 +
        noise(p * 3, q * 3) * 0.28 +
        noise(p * 8, q * 8) * 0.16 +
        noise(p * 23, q * 23) * 0.1;
      const d = y - 0.54 + (x - 0.7) * 2.8 + 0.42 * (n - 0.5);
      const k = (i + j * a.width) * 4;
      const col = d > 0.04 ? [254, 174, 96] : [102, 178, 186];
      f[k] = col[0];
      f[k + 1] = col[1];
      f[k + 2] = col[2];
      f[k + 3] =
        Math.max(0, n - 0.25) ** 2 *
        1150 *
        Math.exp(-d * d * 5) *
        (night ? 1 : 0.54);
    }
  b.putImageData(pixels, 0, 0);
  c.drawImage(a, 0, 0, w, h);
  for (let i = 0; i < Math.min((w * h) / 76, 17500); i++) {
    const x = u(),
      y = i % 2 ? u() : 0.54 - (x - 0.7) * 2.8 + (u() + u() - 1) * 0.57;
    const r = 0.28 + u() ** 5 * 1.65,
      color = colors[i % 3];
    if (i % 59 === 0) glow(c, x * w, y * h, 8, color, 0.75);
    c.globalAlpha = 0.26 + u() * 0.74;
    c.fillStyle = color;
    c.fillRect(x * w, y * h, r, r);
  }
}

export function Field({
  night,
  rate,
  still,
  eco,
}: {
  night: boolean;
  rate: number;
  still: boolean;
  eco: boolean;
}) {
  const disk = useRef<HTMLCanvasElement>(null),
    breath = useRef<HTMLCanvasElement>(null),
    flow = useRef<HTMLCanvasElement>(null),
    bg = useRef<HTMLCanvasElement>(null),
    visRef = useRef(true),
    toggleRef = useRef<(v: boolean) => void>(() => {});

  useLayoutEffect(() => {
    const aEl = disk.current!,
      bEl = breath.current!,
      ac = aEl.getContext("2d"),
      bc = bEl.getContext("2d");
    if (ac && bc) {
      aEl.width = aEl.height = bEl.width = bEl.height = 600;
      ac.scale(1.25, 1.25);
      bc.scale(1.25, 1.25);
      paintMilky(ac, bc, night);
    }
    return track(aEl.closest<HTMLElement>(".field")!, (v) => {
      visRef.current = v;
      toggleRef.current(v);
    });
  }, [night]);

  useLayoutEffect(() => {
    const el = bg.current!;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          const scale = Math.min(devicePixelRatio, 1.5);
          el.width = Math.max(2, Math.round(el.clientWidth * scale));
          el.height = Math.max(2, Math.round(el.clientHeight * scale));
          const c = el.getContext("2d");
          if (c) expose(c, el.width, el.height, night);
        });
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [night]);

  // Lightweight 30fps live star-stream along spiral arms + twinkling parallax stars.
  // Automatically halts (0% CPU) when offscreen, hidden, idle (data-rest), eco, or reduced-motion.
  useEffect(() => {
    const el = flow.current,
      c = el?.getContext("2d");
    if (!el || !c) return;
    const W = 640,
      H = 176;
    el.width = W;
    el.height = H;
    const u = rng("sidereal:stream");
    const cols = night
      ? ["#ffca82", "#96ddff", "#fff7e2", "#f694b0"]
      : ["#9c5216", "#165c80", "#582c0e", "#9e3858"];
    const stream = Array.from({ length: 135 }, (_, i) => [
      i % 4,
      u(),
      (u() - 0.5) * 0.42,
      0.032 + u() * 0.048,
      0.9 + u() * 1.4,
      i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : i % 11 === 0 ? 3 : 2,
      u() * 6.28,
    ]);
    const stars = Array.from({ length: 84 }, (_, i) => [
      u() * W,
      u() * H,
      (i % 3 === 0 ? 1 : i % 3 === 1 ? 2.4 : 4.2) * (i % 2 ? 1 : -0.6),
      i < 16 ? 2.2 + u() * 2.2 : 0.9 + u() * 1.1,
      u() * 6.28,
      1.1 + u() * 1.9,
      i % 3,
      i < 16 ? 1 : 0,
    ]);
    const cosT = Math.cos((-13 * Math.PI) / 180),
      sinT = Math.sin((-13 * Math.PI) / 180);
    const proj = (
      arm: number,
      uu: number,
      sp: number,
      cx: number,
      cy: number,
      rad: number,
    ) => {
      const d = 22 + uu * 206,
        a = (arm * Math.PI) / 2 - 3.55 * Math.log(d / 42) + sp,
        gx = (d * Math.cos(a) * rad) / 240,
        gy = (d * Math.sin(a) * rad * 0.39) / 240;
      return [cx + gx * cosT - gy * sinT, cy + gx * sinT + gy * cosT] as const;
    };

    const drawFrame = (t: number) => {
      c.clearRect(0, 0, W, H);
      const mob = innerWidth <= 740,
        cx = W * (mob ? 0.68 : 0.46),
        cy = H * (mob ? 0.36 : 0.5),
        rad = mob ? 200 : 185;
      for (let w = 0; w < 6; w++) {
        const uu = (w / 6 + t * 0.045) % 1,
          [wx, wy] = proj(w % 2, uu, 0, cx, cy, rad);
        glow(
          c,
          wx,
          wy,
          20 + uu * 18,
          cols[w % 2],
          Math.sin(uu * Math.PI) *
            (0.45 + 0.55 * Math.sin(t * 1.4 + w * 1.7)) *
            (night ? 0.34 : 0.22),
        );
      }
      glow(
        c,
        cx,
        cy,
        42,
        cols[0],
        (0.22 + 0.16 * Math.sin(t * 1.1)) * (night ? 1 : 0.65),
      );
      c.lineCap = "round";
      for (const p of stream) {
        const u1 = (p[1] + t * p[3]) % 1,
          [x1, y1] = proj(p[0], u1, p[2], cx, cy, rad),
          [x0, y0] = proj(p[0], Math.max(0.001, u1 - 0.032), p[2], cx, cy, rad);
        c.strokeStyle = cols[p[5]];
        c.lineWidth = p[4];
        c.globalAlpha =
          Math.sin(u1 * Math.PI) *
          (0.45 + 0.55 * Math.sin(t * 2.1 + p[6])) *
          (night ? 0.78 : 0.58);
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      }
      for (const s of stars) {
        const x = (((s[0] + t * s[2]) % W) + W) % W,
          tw = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(t * s[5] + s[4]));
        if (s[7])
          sparkle(
            c,
            x,
            s[1],
            s[3] * (0.75 + 0.45 * tw),
            cols[s[6]],
            tw * (night ? 0.92 : 0.68),
          );
        else {
          c.fillStyle = cols[s[6]];
          c.globalAlpha = tw * (night ? 0.88 : 0.64);
          c.fillRect(x, s[1], s[3], s[3]);
        }
      }
    };

    drawFrame(1.4);
    if (eco || matchMedia("(prefers-reduced-motion:reduce)").matches) return;

    let raf = 0,
      last = 0,
      t0 = performance.now();
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const canRun = () =>
      visRef.current &&
      !document.hidden &&
      !document.documentElement.hasAttribute("data-rest");
    const tick = (now: number) => {
      raf = 0;
      if (!canRun()) return;
      if (now - last >= 33) {
        last = now;
        drawFrame((now - t0) * 0.001);
      }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      if (canRun()) {
        if (!raf) raf = requestAnimationFrame(tick);
      } else stop();
    };
    toggleRef.current = sync;
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("sidereal-wake", sync);
    return () => {
      toggleRef.current = () => {};
      stop();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("sidereal-wake", sync);
    };
  }, [night, eco]);

  const period =
    5.2 - Math.min(3.2, Math.floor(Math.log10(1 + rate / 100000) * 1.1));
  return (
    <div className="field" data-still={eco || undefined} aria-hidden="true">
      <canvas ref={bg} className="sky-bg" />
      <div className="orbit">
        <canvas ref={disk} className="mw-arms" />
        <canvas ref={breath} className="mw-breath" />
      </div>
      <canvas ref={flow} className="mw-flow" />
      {!still &&
        [152, 163, 144, 157, 138, 168, 149].map((angle, i) => (
          <i
            key={angle}
            style={{
              ["--x" as string]: 40 + ((i * 11) % 31) + "%",
              top: -5 - (i % 4) * 2 + "%",
              width: 122 + (i % 3) * 18 + "px",
              rotate: angle + "deg",
              animationDuration: (period + (i % 3) * 0.55).toFixed(2) + "s",
              animationDelay: ((-i * period) / 7).toFixed(2) + "s",
            }}
          />
        ))}
    </div>
  );
}

// The three fixed star plates are rasterized once, then faded out of phase.
// Viewport units adapt the field to a resized window without JS resize handlers.
export const Firmament = memo(function Firmament({
  eco,
  meteors,
}: {
  eco: boolean;
  meteors: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => track(ref.current!), []);
  const random = rng("sidereal / zenith");
  const plates = [0, 1, 2].map((layer) => {
    const stars = Array.from({ length: 160 }, (_, i) => {
      const pos = () => (random() * 100).toFixed(2);
      const tint =
        i % 5 === 0 ? "var(--mint)" : i % 3 ? "var(--gold)" : "var(--ink)";
      const x = pos(),
        y = pos();
      const offset = x + "vw " + y + "vh ";
      return (
        offset +
        (i % 9 ? "0 0 " : "1px .6px ") +
        tint +
        (i % 19 ? "" : "," + offset + "4px 1px " + tint)
      );
    });
    return (
      <b
        key={layer}
        style={{
          boxShadow: stars.join(","),
          animationDuration: 4 + layer * 1.3 + "s",
          animationDelay: -layer * 1.8 + "s",
        }}
      />
    );
  });
  return (
    <div
      ref={ref}
      className="firmament"
      data-still={eco || undefined}
      aria-hidden="true"
    >
      {plates}
      {!eco &&
        meteors &&
        Array.from({ length: 11 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 12 + ((i * 37) % 96) + "%",
              top: ((i * 29) % 97) - 6 + "%",
              rotate: 138 + random() * 15 + "deg",
              animationDelay: -i * 0.87 + "s",
              animationDuration: 7 + random() * 3 + "s",
            }}
          />
        ))}
    </div>
  );
});
