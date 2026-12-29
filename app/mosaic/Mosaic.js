"use client";
import { useEffect, useRef, useState } from "react";
import BackButton from "../BackButton";
import styles from "./mosaic.module.css";

const TILE = 160;
const COLS = 56;

const load = (name) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `/api/photo?name=${name}`;
  });

// chobir majhkhan theke square crop
function square(img) {
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const s = Math.min(img.width, img.height);
  c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, TILE, TILE);
  return c;
}

function pixels(source, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

export default function Mosaic({ intro, message }) {
  const canvasRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pointers = new Map();
    let cells = [], tiles = [], rows = 0, W, H, cell, view, moved = false, alive = true, frame;

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.min((W * 0.94) / COLS, (H * 0.8) / rows);
      view = { zoom: 1, x: (W - cell * COLS) / 2, y: (H - cell * rows) / 2 - H * 0.03 };
      redraw();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const size = cell * view.zoom;
      // zoom korle color tint soraiya asol chobi dekhay
      const tint = Math.max(0, 0.55 - (size - cell) / 90);
      for (const c of cells) {
        const x = view.x + c.col * size;
        const y = view.y + c.row * size;
        if (x > W || y > H || x + size < 0 || y + size < 0) continue;
        ctx.drawImage(tiles[c.tile], x, y, size + 0.5, size + 0.5);
        if (tint > 0) {
          ctx.globalAlpha = tint;
          ctx.fillStyle = c.color;
          ctx.fillRect(x, y, size + 0.5, size + 0.5);
          ctx.globalAlpha = 1;
        }
      }
    }

    function redraw() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }

    function zoomAt(px, py, factor) {
      const max = Math.max(1, (Math.min(W, H) * 0.6) / cell);
      const zoom = Math.min(max, Math.max(1, view.zoom * factor));
      const k = zoom / view.zoom;
      view = { zoom, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
      redraw();
    }

    const down = (e) => {
      canvas.setPointerCapture(e.pointerId);
      if (pointers.size === 0) moved = false;
      else moved = true;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    };

    const move = (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const before = [...pointers.values()].map((q) => ({ ...q }));
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) moved = true;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 1) {
        view.x += dx;
        view.y += dy;
        redraw();
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const old = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y);
        view.x += dx / 2;
        view.y += dy / 2;
        if (old > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y) / old);
      }
    };

    const up = (e) => {
      if (!pointers.delete(e.pointerId) || moved || e.type === "pointercancel") return;
      const size = cell * view.zoom;
      const col = Math.floor((e.clientX - view.x) / size);
      const row = Math.floor((e.clientY - view.y) / size);
      const hit = cells.find((c) => c.col === col && c.row === row);
      if (hit) setOpen(hit.name);
    };

    const wheel = (e) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.002));
    };

    async function build() {
      setStatus("Memory gulo sajacchi...");
      const res = await fetch("/api/photos");
      if (!res.ok) throw new Error("list");
      const names = await res.json();
      const [face, ...images] = await Promise.all([load("face"), ...names.map(load)]);
      if (!alive || images.length === 0) return;

      tiles = images.map(square);
      const averages = tiles.map((t) => pixels(t, 1, 1));
      rows = Math.round((COLS * face.height) / face.width);
      const target = pixels(face, COLS, rows);
      const used = new Array(tiles.length).fill(0);
      const share = (COLS * rows) / tiles.length;

      // random order e boshale repeat gulo chhoriye thake
      const order = [...Array(COLS * rows).keys()].sort(() => Math.random() - 0.5);
      const grid = new Array(COLS * rows).fill(-1);
      for (const n of order) {
        const col = n % COLS, row = Math.floor(n / COLS), i = n * 4;
        const near = [n - 1, n + 1, n - COLS, n + COLS].map((m) => grid[m]);
        let best = 0, bestScore = Infinity;
        averages.forEach((a, t) => {
          const diff = (a[0] - target[i]) ** 2 + (a[1] - target[i + 1]) ** 2 + (a[2] - target[i + 2]) ** 2;
          const score = diff + (used[t] / share) * 6000 + (near.includes(t) ? 20000 : 0);
          if (score < bestScore) { best = t; bestScore = score; }
        });
        used[best]++;
        grid[n] = best;
        cells.push({
          col, row, tile: best, name: names[best],
          color: `rgb(${target[i]},${target[i + 1]},${target[i + 2]})`,
        });
      }

      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      canvas.addEventListener("wheel", wheel, { passive: false });
      window.addEventListener("resize", fit);
      fit();
      setStatus("ready");
    }

    build().catch(() => alive && setStatus("Chobi load hoyni"));

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", fit);
    };
  }, [started]);

  return (
    <main className={styles.main}>
      <BackButton />
      <canvas ref={canvasRef} className={styles.canvas} />
      {!started && <button className={styles.intro} onClick={() => setStarted(true)}>{intro}</button>}
      {status && (
        <p className={`${styles.message} ${styles.show}`}>
          {status === "ready" ? <>{message}<small>Zoom koro, chobite tap koro</small></> : status}
        </p>
      )}
      {open && (
        <div className={styles.viewer} onClick={() => setOpen(null)}>
          <img src={`/api/photo?name=${open}`} alt="memory" />
        </div>
      )}
    </main>
  );
}
