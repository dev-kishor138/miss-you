"use client";
import { useState } from "react";
import BackButton from "../BackButton";
import styles from "./recap.module.css";

const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

export default function Story({ data: d, finalMessage }) {
  const [i, setI] = useState(0);
  const slides = [
    ["Mimu 🌷", "Amader Recap", "20 September theke 23 December, 2026"],
    ["Amra pathiyechi", d.total.toLocaleString("en-US"), "ta message"],
    ["Ke beshi bokbok kore?", `Ami ${d.mine}`, `Tumi ${d.hers}`],
    ["Valobashar kotha", `${d.loveMine + d.loveHers} bar`, `Ami ${d.loveMine}, tumi ${d.loveHers} ❤️`],
    ["Sobcheye beshi kotha", "6 December", `ek dinei ${d.topDay} ta message`],
    ["Amader prime time", "Raat 10 ta", "tokhon golpo jome"],
    ["Tana kotha hoyeche", `${d.streak} din`, "ekdin o bad jay ni"],
    ["Share korechi", `${d.photos} chobi`, `ar ${d.videos} ta video`],
    ["Tomar signature emoji", d.herEmoji[0], `${d.herEmoji[1]} bar! Er mane ta ekhono bujhi ni`],
    ["Ar amar ta", d.myEmoji[0], `${d.myEmoji[1]} bar, shudhu tomar jonno`],
    ["Sheshe ekta kotha", "🤍", finalMessage],
  ];
  const [top, big, bottom] = slides[i];
  const last = i === slides.length - 1;

  return (
    <main className={`${styles.story} ${TONES[i % 4]}`} onClick={() => setI(last ? 0 : i + 1)}>
      <BackButton />
      <div className={styles.progress}>
        {slides.map((_, k) => <span key={k} className={k <= i ? styles.on : ""} />)}
      </div>
      <section key={i}>
        <p>{top}</p>
        <h1>{big}</h1>
        <p>{bottom}</p>
      </section>
      <button className={styles.btn}>{last ? "Abar dekho" : "Tap"}</button>
    </main>
  );
}
