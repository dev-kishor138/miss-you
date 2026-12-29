"use client";
import { useEffect, useRef, useState } from "react";
import BackButton from "../BackButton";
import styles from "./particle.module.css";

export default function Portrait({ intro, message }) {
  const canvasRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pointer = { x: -9999, y: -9999 };
    const img = new Image();
    let particles = [], frame, size = 3, W, H, timer;

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scale = Math.min((W * 0.92) / img.width, (H * 0.72) / img.height);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const off = document.createElement("canvas");
      off.width = w; off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true });
      o.drawImage(img, 0, 0, w, h);
      const data = o.getImageData(0, 0, w, h).data;

      // phone e kom particle, computer e beshi
      const slowPhone =
        W < 700 || (typeof navigator !== "undefined" && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      const max = slowPhone ? (W < 700 ? 5000 : 8000) : 14000;
      let solid = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) solid++;
      const gap = Math.max(2, Math.sqrt(solid / max));
      size = gap * 0.85;

      const next = [];
      const left = (W - w) / 2, top = (H - h) / 2 - H * 0.04;
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          const i = (Math.floor(y) * w + Math.floor(x)) * 4;
          if (data[i + 3] <= 128) continue;
          const old = particles[next.length];
          next.push({
            x: old ? old.x : Math.random() * W,
            y: old ? old.y : Math.random() * H,
            vx: 0, vy: 0, tx: left + x, ty: top + y,
            color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
          });
        }
      }
      particles = next;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const radius = Math.min(90, W * 0.18);
      for (const p of particles) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < radius && d > 0) {
          const force = (1 - d / radius) * 6;
          p.vx += (dx / d) * force;
          p.vy += (dy / d) * force;
        }
        p.vx = (p.vx + (p.tx - p.x) * 0.012) * 0.86;
        p.vy = (p.vy + (p.ty - p.y) * 0.012) * 0.86;
        p.x += p.vx; p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, size, size);
      }
      frame = requestAnimationFrame(draw);
    }

    const move = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; };
    const leave = () => { pointer.x = -9999; pointer.y = -9999; };
    const up = (e) => { if (e.pointerType !== "mouse") leave(); };
    const resize = () => build();

    img.onload = () => {
      build();
      draw();
      canvas.addEventListener("pointerdown", move);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", leave);
      canvas.addEventListener("pointerleave", leave);
      window.addEventListener("resize", resize);
      timer = setTimeout(() => setDone(true), 3000);
    };
    img.onerror = () => setError(true);
    img.src = "/api/photo?name=particle";

    return () => {
      img.onload = img.onerror = null;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", leave);
      canvas.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", resize);
    };
  }, [started]);

  return (
    <main className={styles.main}>
      <BackButton />
      <canvas ref={canvasRef} className={styles.canvas} />
      {!started && (
        <button className={styles.intro} onClick={() => setStarted(true)}>{intro}</button>
      )}
      <p className={done || error ? `${styles.message} ${styles.show}` : styles.message}>
        {error ? "Photo load hoyni" : done && message}
      </p>
    </main>
  );
}
