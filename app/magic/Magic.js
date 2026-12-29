"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MEDIAPIPE } from "../../config";
import BackButton from "../BackButton";
import { COUNT, heart, flower, cloud, textPoints } from "./shapes";
import styles from "./magic.module.css";

const GESTURES = { Open_Palm: "fireworks", Closed_Fist: "heart", ILoveYou: "name", Victory: "flower" };
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

export default function Magic({ name: displayName, intro }) {
  const mount = useRef(null);
  const video = useRef(null);
  const mode = useRef("cloud");
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState("");

  const show = (next) => (mode.current = next);

  // particle scene
  useEffect(() => {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x07040d);
    mount.current.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 4;

    const slowPhone =
      window.innerWidth < 700 ||
      (typeof navigator !== "undefined" && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    const activeCount = slowPhone ? 2200 : COUNT;

    const pos = new Float32Array(activeCount * 3);
    const col = new Float32Array(activeCount * 3);
    const target = new Float32Array(activeCount * 3);
    const goal = new Float32Array(activeCount * 3);
    const vel = new Float32Array(activeCount * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const material = new THREE.PointsMaterial({
      size: 0.03, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    scene.add(new THREE.Points(geometry, material));

    let scale = 1;
    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // screen er width onujayi shape chhoto-boro
      scale = Math.min(1.5, 2.1 * camera.aspect);
    };
    resize();
    window.addEventListener("resize", resize);

    const color = new THREE.Color();
    const name = textPoints(displayName);
    let current = "", burst = 0, frame;

    function setShape(kind) {
      for (let i = 0; i < activeCount; i++) {
        let p;
        if (kind === "name" && name.length) {
          const [x, y] = name[i % name.length];
          p = [x, y, 0, i % 2 ? 0xfbf1ea : 0xe8638c];
        } else p = (kind === "heart" ? heart : kind === "flower" ? flower : cloud)(i);
        target.set([p[0], p[1], p[2]], i * 3);
        color.set(p[3]).toArray(goal, i * 3);
      }
    }

    function firework() {
      // 7 ta jaygay ekshathe fute
      const centers = Array.from({ length: 7 }, () => [
        (Math.random() - 0.5) * 2 * scale, Math.random() * 1.8 - 0.4, color.setHSL(Math.random(), 1, 0.6).clone(),
      ]);
      for (let i = 0; i < activeCount; i++) {
        const [x, y, c] = centers[i % 7];
        const a = Math.random() * Math.PI * 2, s = Math.random() * 0.028;
        pos.set([x, y, 0], i * 3);
        vel.set([Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.5) * s], i * 3);
        c.toArray(col, i * 3);
      }
    }

    function animate(time) {
      const kind = mode.current;
      if (kind !== current) {
        current = kind;
        burst = 0;
        if (kind !== "fireworks") setShape(kind);
      }
      if (kind === "fireworks") {
        if (time > burst) { firework(); burst = time + 1400; }
        for (let k = 0; k < activeCount * 3; k++) {
          vel[k] *= 0.975;
          if (k % 3 === 1) vel[k] -= 0.00025;
          pos[k] += vel[k];
          col[k] *= 0.988;
        }
      } else {
        const beat = kind === "heart" ? 1 + 0.06 * Math.sin(time / 160) : 1;
        for (let k = 0; k < activeCount * 3; k++) {
          pos[k] += (target[k] * scale * beat - pos[k]) * 0.07;
          col[k] += (goal[k] - col[k]) * 0.07;
        }
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [displayName]);

  // camera + gesture
  useEffect(() => {
    if (!started) return;
    let alive = true, frame, stream, recognizer, last = "", seen = 0, lastTime = -1;

    async function run() {
      setStatus("Camera chalu hocche...");
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 } });
      if (!alive) return stream.getTracks().forEach((t) => t.stop());
      video.current.srcObject = stream;
      await video.current.play();

      const { FilesetResolver, GestureRecognizer } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks(
        `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE}/wasm`
      );
      const made = await GestureRecognizer.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: "VIDEO",
      });
      if (!alive) return made.close();
      recognizer = made;
      setStatus("✋ fireworks   ✊ heart   🤟 naam   ✌️ phool");

      const detect = () => {
        const v = video.current;
        if (!alive || !v) return;
        if (v.currentTime !== lastTime) {
          lastTime = v.currentTime;
          const found = recognizer.recognizeForVideo(v, performance.now()).gestures[0]?.[0];
          const next = found && found.score > 0.5 ? GESTURES[found.categoryName] : undefined;
          seen = next && next === last ? seen + 1 : 0;
          last = next;
          if (seen >= 4) show(next); // kompon theke bachte
        }
        frame = requestAnimationFrame(detect);
      };
      detect();
    }

    run().catch(() => alive && setStatus("Camera/model load hoyni. Nicher button chapo."));

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      recognizer?.close();
    };
  }, [started]);

  return (
    <main className={styles.main}>
      <BackButton />
      <div ref={mount} className={styles.canvasMount} />
      <video ref={video} muted playsInline hidden={!started} className={styles.video} />
      {!started ? (
        <div className={styles.intro}>
          <button className={styles.btn} onClick={() => setStarted(true)}>{intro}</button>
          <small>Camera allow koro. Video kothao jay na.</small>
        </div>
      ) : (
        <div className={styles.bar}>
          <p>{status}</p>
          <div>
            <button className={styles.btn} onClick={() => show("fireworks")} aria-label="fireworks">🎆</button>
            <button className={styles.btn} onClick={() => show("heart")} aria-label="heart">❤️</button>
            <button className={styles.btn} onClick={() => show("name")} aria-label="name">🤟</button>
            <button className={styles.btn} onClick={() => show("flower")} aria-label="flower">🌸</button>
          </div>
        </div>
      )}
    </main>
  );
}
