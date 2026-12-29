"use client";
import { useEffect, useRef, useState } from "react";
import BackButton from "../BackButton";
import styles from "./mosaic.module.css";

const TILE = 160;
const MAX_OFFSCREEN_PIXELS = 16_000_000;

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
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const s = Math.min(w, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, TILE, TILE);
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

// target face er contrast ar sharpness ektu baray, jate chokh-thot sposto thake
function enhanceTarget(data, w, h) {
  const contrasted = new Float32Array(w * h * 3);
  const contrast = 1.18;
  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    contrasted[j] = Math.max(0, Math.min(255, 128 + (data[i] - 128) * contrast));
    contrasted[j + 1] = Math.max(0, Math.min(255, 128 + (data[i + 1] - 128) * contrast));
    contrasted[j + 2] = Math.max(0, Math.min(255, 128 + (data[i + 2] - 128) * contrast));
  }
  const out = new Uint8ClampedArray(w * h * 3);
  const amount = 0.35;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 3;
      const lx = Math.max(0, x - 1);
      const rx = Math.min(w - 1, x + 1);
      const uy = Math.max(0, y - 1);
      const dy = Math.min(h - 1, y + 1);
      const l = (y * w + lx) * 3;
      const r = (y * w + rx) * 3;
      const u = (uy * w + x) * 3;
      const d = (dy * w + x) * 3;
      for (let c = 0; c < 3; c++) {
        const avg = (contrasted[l + c] + contrasted[r + c] + contrasted[u + c] + contrasted[d + c]) * 0.25;
        out[idx + c] = Math.max(0, Math.min(255, contrasted[idx + c] * (1 + amount) - avg * amount));
      }
    }
  }
  return out;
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
    let cells = [],
      tiles = [],
      cols = 140,
      rows = 0,
      preTile = 16,
      preCanvas = null,
      tintCanvas = null,
      W,
      H,
      cell,
      view,
      moved = false,
      alive = true,
      frame;

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.min((W * 0.92) / cols, (H * 0.72) / rows);
      view = { zoom: 1, x: (W - cell * cols) / 2, y: (H - cell * rows) / 2 - H * 0.02 };
      redraw();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      if (!preCanvas) return;
      const size = cell * view.zoom;
      // zoom korle color blend 0.65 theke 0 te fade hoy
      const fadeSpan = Math.max(cell * 3, 60);
      const tint = Math.max(0, 0.65 * (1 - (size - cell) / fadeSpan));

      if (size <= preTile * 1.5) {
        const totalW = cols * size;
        const totalH = rows * size;
        ctx.drawImage(preCanvas, view.x, view.y, totalW, totalH);
        if (tint > 0 && tintCanvas) {
          ctx.save();
          ctx.globalAlpha = tint;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tintCanvas, view.x, view.y, totalW, totalH);
          ctx.restore();
        }
        return;
      }

      const c0 = Math.max(0, Math.floor(-view.x / size));
      const c1 = Math.min(cols - 1, Math.ceil((W - view.x) / size));
      const r0 = Math.max(0, Math.floor(-view.y / size));
      const r1 = Math.min(rows - 1, Math.ceil((H - view.y) / size));

      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const item = cells[r * cols + c];
          if (!item) continue;
          const x = view.x + c * size;
          const y = view.y + r * size;
          ctx.drawImage(tiles[item.tile], x, y, size + 0.5, size + 0.5);
          if (tint > 0) {
            ctx.globalAlpha = tint;
            ctx.fillStyle = item.color;
            ctx.fillRect(x, y, size + 0.5, size + 0.5);
            ctx.globalAlpha = 1;
          }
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
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      const hit = cells[row * cols + col];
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
      const [face, ...results] = await Promise.all([
        load("face"),
        ...names.map((n) =>
          load(n).then(
            (img) => ({ ok: true, name: n, img }),
            () => ({ ok: false, name: n })
          )
        ),
      ]);
      const valid = [];
      for (const item of results) {
        if (item.ok) valid.push(item);
        else console.warn("Skipping broken mosaic image:", item.name);
      }
      const images = valid.map((v) => v.img);
      const validNames = valid.map((v) => v.name);
      if (!alive) return;
      if (images.length === 0) {
        setStatus("Chobi load hoyni");
        return;
      }

      const slowPhone =
        window.innerWidth < 700 ||
        (typeof navigator !== "undefined" && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      cols = slowPhone ? 100 : 140;
      rows = Math.max(1, Math.round((cols * face.height) / face.width));

      tiles = images.map(square);
      // 3x3 color grid signature per tile (27 values)
      const tileSigs = tiles.map((t) => {
        const d = pixels(t, 3, 3);
        const sig = new Uint8Array(27);
        for (let k = 0, j = 0; k < d.length; k += 4, j += 3) {
          sig[j] = d[k];
          sig[j + 1] = d[k + 1];
          sig[j + 2] = d[k + 2];
        }
        return sig;
      });

      const tw = cols * 3;
      const th = rows * 3;
      const target = enhanceTarget(pixels(face, tw, th), tw, th);
      const totalCells = cols * rows;
      const used = new Array(tiles.length).fill(0);
      const share = totalCells / tiles.length;

      // random order e boshale repeat gulo chhoriye thake
      const order = [...Array(totalCells).keys()].sort(() => Math.random() - 0.5);
      const grid = new Array(totalCells).fill(-1);
      cells = new Array(totalCells);
      const cellSig = new Uint8Array(27);

      for (const n of order) {
        const col = n % cols;
        const row = Math.floor(n / cols);
        const near = [
          col > 0 ? grid[n - 1] : -1,
          col < cols - 1 ? grid[n + 1] : -1,
          row > 0 ? grid[n - cols] : -1,
          row < rows - 1 ? grid[n + cols] : -1,
        ];

        let rSum = 0, gSum = 0, bSum = 0, sIdx = 0;
        const baseY = row * 3;
        const baseX = col * 3;
        for (let sy = 0; sy < 3; sy++) {
          for (let sx = 0; sx < 3; sx++) {
            const p = ((baseY + sy) * tw + (baseX + sx)) * 3;
            const r = target[p], g = target[p + 1], b = target[p + 2];
            cellSig[sIdx++] = r;
            cellSig[sIdx++] = g;
            cellSig[sIdx++] = b;
            rSum += r;
            gSum += g;
            bSum += b;
          }
        }

        let best = 0;
        let bestScore = Infinity;
        for (let t = 0; t < tileSigs.length; t++) {
          const sig = tileSigs[t];
          let diff = 0;
          for (let k = 0; k < 27; k++) {
            const d = sig[k] - cellSig[k];
            diff += d * d;
          }
          const score =
            diff / 9 +
            (used[t] / share) * 4500 +
            (near.includes(t) ? 250000 : 0);
          if (score < bestScore) {
            best = t;
            bestScore = score;
          }
        }

        used[best]++;
        grid[n] = best;
        cells[n] = {
          col,
          row,
          tile: best,
          name: validNames[best],
          color: `rgb(${Math.round(rSum / 9)},${Math.round(gSum / 9)},${Math.round(bSum / 9)})`,
        };
      }

      // pre-render full mosaic once to offscreen canvas (~16px per tile, < 16M px)
      preTile = Math.max(4, Math.min(16, Math.floor(Math.sqrt(MAX_OFFSCREEN_PIXELS / totalCells))));
      preCanvas = document.createElement("canvas");
      preCanvas.width = cols * preTile;
      preCanvas.height = rows * preTile;
      const pctx = preCanvas.getContext("2d");

      tintCanvas = document.createElement("canvas");
      tintCanvas.width = cols;
      tintCanvas.height = rows;
      const tctx = tintCanvas.getContext("2d");

      for (let i = 0; i < totalCells; i++) {
        const c = cells[i];
        pctx.drawImage(tiles[c.tile], c.col * preTile, c.row * preTile, preTile, preTile);
        tctx.fillStyle = c.color;
        tctx.fillRect(c.col, c.row, 1, 1);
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

    build().catch((err) => {
      console.error("Mosaic load failed:", err);
      if (alive) setStatus("Chobi load hoyni");
    });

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
