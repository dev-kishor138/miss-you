import Link from "next/link";
import { isAuthed } from "./auth";
import styles from "./home.module.css";

const EXPERIENCES = [
  { href: "/particle", title: "Particle Love", desc: "A portrait formed from living particles" },
  { href: "/mosaic", title: "Memory Mosaic", desc: "Every memory woven into one picture" },
  { href: "/magic", title: "Hand Magic", desc: "Draw hearts, flowers & fireworks with your hands" },
  { href: "/string", title: "String Art", desc: "Woven thread by thread" },
  { href: "/recap", title: "Recap 2026", desc: "Our 2026 story" },
];

export default async function Page({ searchParams }) {
  if (!(await isAuthed())) {
    const { wrong } = await searchParams;
    return (
      <main className={styles.loginMain}>
        <form className={styles.loginForm} action="/api/login" method="post">
          <p>{wrong ? "Hoyni, abar try koro" : "Secret word ta bolo"}</p>
          <input type="password" name="password" required autoFocus />
          <button>Open</button>
        </form>
      </main>
    );
  }

  return (
    <main className={styles.homeMain}>
      <h1 className={styles.title}>For you ❤️</h1>
      <div className={styles.grid}>
        {EXPERIENCES.map((item) => (
          <Link key={item.href} href={item.href} className={styles.card}>
            <h2>{item.title}</h2>
            <p>{item.desc}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
