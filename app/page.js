import Link from "next/link";
import { isAuthed } from "./auth";
import styles from "./home.module.css";

const EXPERIENCES = [
  { href: "/particle", icon: "✨", title: "Particle Love", hint: "A portrait formed from living light" },
  { href: "/mosaic", icon: "🖼️", title: "Memory Mosaic", hint: "Every memory woven into one picture" },
  { href: "/magic", icon: "🪄", title: "Hand Magic", hint: "Shape hearts, flowers & fireworks in air" },
  { href: "/string", icon: "🧵", title: "String Art", hint: "Woven thread by thread on canvas" },
  { href: "/recap", icon: "🌷", title: "Recap 2026", hint: "Our year together, slide by slide" },
];

export default async function Page({ searchParams }) {
  if (!(await isAuthed())) {
    const { wrong } = await searchParams;
    return (
      <main className={styles.loginMain}>
        <div className={styles.giftCard}>
          <span className={styles.emblem} aria-hidden="true">🌹</span>
          <h1 className={styles.loginTitle}>For you</h1>
          <form className={styles.loginForm} action="/api/login" method="post">
            <p className={wrong ? styles.errorText : styles.promptText}>
              {wrong ? "Hoyni, abar try koro" : "Secret word ta bolo"}
            </p>
            <input
              type="password"
              name="password"
              placeholder="Secret word"
              aria-label="Secret word"
              required
              autoFocus
            />
            <button type="submit">Open</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.homeMain}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Midnight Rose</p>
          <h1 className={styles.title}>For you</h1>
          <p className={styles.subtitle}>Five little worlds, made just for us</p>
        </header>

        <nav className={styles.list} aria-label="Experiences">
          {EXPERIENCES.map((item) => (
            <Link key={item.href} href={item.href} className={styles.card}>
              <span className={styles.cardIcon} aria-hidden="true">{item.icon}</span>
              <span className={styles.cardBody}>
                <span className={styles.cardTitle}>{item.title}</span>
                <span className={styles.cardHint}>{item.hint}</span>
              </span>
              <span className={styles.cardArrow} aria-hidden="true">→</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
