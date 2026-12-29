"use client";
import { useEffect, useRef, useState } from "react";
import BackButton from "../BackButton";
import styles from "./string.module.css";

const PINS = 360;     // 360 ta sui (1 degree por por)
const LINES = 7200;   // 7200 ta suta (sharp + balanced density)
const SIZE = 520;     // hisab er resolution
const OUT = 1200;     // screen e akar resolution
const WEIGHT = 14;    // canvas alpha (0.18) er sathe matched

const makePins = (size) =>
  Array.from({ length: PINS }, (_, i) => {
    const a = (i / PINS) * Math.PI * 2;
    const r = size / 2 - 2;
    return [size / 2 + r * Math.cos(a), size / 2 + r * Math.sin(a)];
  });

function linePixels(a, b, pins) {
  const [x1, y1] = pins[a];
  const [x2, y2] = pins[b];
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  const out = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = Math.round(x1 + ((x2 - x1) * i) / n);
    const y = Math.round(y1 + ((y2 - y1) * i) / n);
    out[i] = y * SIZE + x;
  }
  return out;
}

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let sum = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) sum += src[row + Math.max(0, Math.min(w - 1, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / win;
      sum += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += tmp[Math.max(0, Math.min(h - 1, y)) * w + x];
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / win;
      sum += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return dst;
}

// ei portrait er jonno exact crop (chokh center e) + sky bad + line-art sharpness
function darkness(img) {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // chobir chokh o mukh circle er majhe rakhar jonno tight portrait crop
  const s = Math.min(img.width, img.height) * 0.86;
  const sx = Math.max(0, (img.width - s) * 0.56);
  const sy = Math.max(0, (img.height - s) * 0.34);
  ctx.drawImage(img, sx, sy, s, s, 0, 0, SIZE, SIZE);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;

  const raw = new Float32Array(SIZE * SIZE);
  const inside = [];
  const cx = SIZE / 2;
  const rad = SIZE / 2 - 2;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // nil akash / sada megh bad dile chul ar chokh poriskar fute othe
      const isSky = b > r + 12 && lum > 145;
      const v = isSky ? 0 : Math.max(0, 255 - lum);
      raw[i] = v;
      if (Math.hypot(x - cx, y - cx) <= rad && v > 0) inside.push(v);
    }
  }

  inside.sort((a, b) => a - b);
  const low = inside[Math.floor(inside.length * 0.06)] || 0;
  const high = inside[Math.floor(inside.length * 0.94)] || 255;

  const norm = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < norm.length; i++) {
    if (raw[i] === 0) continue;
    const t = Math.max(0, Math.min(1, (raw[i] - low) / (high - low || 1)));
    norm[i] = t * t * (3 - 2 * t) * 255;
  }

  const fineBlur = boxBlur(norm, SIZE, SIZE, 3);
  const dark = new Float32Array(SIZE * SIZE);

  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      const i = y * SIZE + x;
      const dist = Math.hypot(x - cx, y - cx);
      if (dist > rad) continue;

      const gx =
        -norm[i - SIZE - 1] + norm[i - SIZE + 1] -
        2 * norm[i - 1] + 2 * norm[i + 1] -
        norm[i + SIZE - 1] + norm[i + SIZE + 1];
      const gy =
        -norm[i - SIZE - 1] - 2 * norm[i - SIZE] - norm[i - SIZE + 1] +
        norm[i + SIZE - 1] + 2 * norm[i + SIZE] + norm[i + SIZE + 1];
      const edge = Math.min(255, Math.hypot(gx, gy) * 0.65);

      const fineDetail = Math.max(0, norm[i] - fineBlur[i]) * 2.4;
      // chokh o mukh er majhkhan (inner 58%) e beshi focus
      const centerBoost = dist < rad * 0.58 ? 1.4 : 0.72;
      const edgeFade = dist > rad * 0.88 ? 1 - (dist - rad * 0.88) / (rad * 0.12) : 1;

      const combined = (norm[i] * 0.42 + fineDetail * 0.75 + edge * 0.75) * centerBoost * edgeFade;
      dark[i] = Math.max(0, Math.min(255, combined));
    }
  }
  return dark;
}

export default function StringArt({ intro, message }) {
  const canvasRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!started) return;
    const ctx = canvasRef.current.getContext("2d");
    const img = new Image();
    let frame;

    img.onload = () => {
      const dark = darkness(img);
      const pinsSize = makePins(SIZE);
      const pinsOut = makePins(OUT);
      const cache = new Map();
      const recent = [];
      let current = 0, count = 0;

      ctx.fillStyle = "#f7f1ea";
      ctx.beginPath();
      ctx.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(16, 5, 14, 0.18)";
      ctx.lineWidth = 0.45;

      function next() {
        let best = -1, bestScore = 2, bestLine;
        for (let p = 0; p < PINS; p++) {
          const gap = Math.abs(p - current);
          if (Math.min(gap, PINS - gap) < 24 || recent.includes(p)) continue;
          const key = Math.min(p, current) * PINS + Math.max(p, current);
          let line = cache.get(key);
          if (!line) cache.set(key, (line = linePixels(current, p, pinsSize)));
          let sum = 0;
          for (const i of line) sum += dark[i];
          const score = sum / line.length;
          if (score > bestScore) { best = p; bestScore = score; bestLine = line; }
        }
        if (best < 0) return false;
        for (const i of bestLine) dark[i] = Math.max(-WEIGHT * 3, dark[i] - WEIGHT);
        ctx.beginPath();
        ctx.moveTo(...pinsOut[current]);
        ctx.lineTo(...pinsOut[best]);
        ctx.stroke();
        recent.push(current);
        if (recent.length > 28) recent.shift();
        current = best;
        return true;
      }

      function step() {
        const batch = count < 100 ? 3 : 32;
        for (let k = 0; k < batch; k++) {
          if (count >= LINES || !next()) return setDone(true);
          count++;
        }
        frame = requestAnimationFrame(step);
      }
      step();
    };
    img.onerror = () => setError(true);
    img.src = "/api/photo?name=string";

    return () => {
      img.onload = img.onerror = null;
      cancelAnimationFrame(frame);
    };
  }, [started]);

  return (
    <main className={styles.main}>
      <BackButton />
      <canvas ref={canvasRef} width={OUT} height={OUT} className={styles.art} hidden={!started} />
      {!started && <button className={styles.intro} onClick={() => setStarted(true)}>{intro}</button>}
      <p className={done || error ? `${styles.message} ${styles.show}` : styles.message}>
        {error ? "Photo load hoyni" : done && message}
      </p>
    </main>
  );
}
