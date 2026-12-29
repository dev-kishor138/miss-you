"use client";
import { useEffect, useRef, useState } from "react";
import BackButton from "../BackButton";
import styles from "./string.module.css";

const PINS = 240;
const LINES = 3200;   // beshi dile gaaro
const SIZE = 400;     // hisab er resolution
const OUT = 1000;     // screen e akar resolution
const WEIGHT = 25;    // ek suta koto andhokar kore

const pinAt = (i, size) => {
  const a = (i / PINS) * Math.PI * 2;
  const r = size / 2 - 1;
  return [size / 2 + r * Math.cos(a), size / 2 + r * Math.sin(a)];
};

function linePixels(a, b) {
  const [x1, y1] = pinAt(a, SIZE);
  const [x2, y2] = pinAt(b, SIZE);
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  const out = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = Math.round(x1 + ((x2 - x1) * i) / n);
    const y = Math.round(y1 + ((y2 - y1) * i) / n);
    out[i] = y * SIZE + x;
  }
  return out;
}

// chobi theke "koto andhokar" map, contrast barano
function darkness(img) {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const s = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, SIZE, SIZE);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const dark = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < dark.length; i++)
    dark[i] = 255 - (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
  const sorted = Float32Array.from(dark).sort();
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const high = sorted[Math.floor(sorted.length * 0.98)];
  return dark.map((v) => Math.max(0, Math.min(255, ((v - low) / (high - low || 1)) * 255)));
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
      const cache = new Map();
      const recent = [];
      let current = 0, count = 0;

      ctx.fillStyle = "#f7f1ea";
      ctx.beginPath();
      ctx.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(25,10,20,0.38)";
      ctx.lineWidth = 0.7;

      function next() {
        let best = -1, bestScore = 8, bestLine; // er kom hole ar suta lage na
        for (let p = 0; p < PINS; p++) {
          const gap = Math.abs(p - current);
          if (Math.min(gap, PINS - gap) < 15 || recent.includes(p)) continue;
          const key = Math.min(p, current) * PINS + Math.max(p, current);
          let line = cache.get(key);
          if (!line) cache.set(key, (line = linePixels(current, p)));
          let sum = 0;
          for (const i of line) sum += dark[i];
          const score = sum / line.length;
          if (score > bestScore) { best = p; bestScore = score; bestLine = line; }
        }
        if (best < 0) return false;
        for (const i of bestLine) dark[i] -= WEIGHT;
        ctx.beginPath();
        ctx.moveTo(...pinAt(current, OUT));
        ctx.lineTo(...pinAt(best, OUT));
        ctx.stroke();
        recent.push(current);
        if (recent.length > 20) recent.shift();
        current = best;
        return true;
      }

      function step() {
        // shurute dhire, pore druto
        const batch = count < 100 ? 1 : 6;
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
