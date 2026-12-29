"use client";
import Link from "next/link";
import styles from "./back.module.css";

export default function BackButton() {
  return (
    <Link href="/" className={styles.back} onClick={(e) => e.stopPropagation()}>
      ← Back
    </Link>
  );
}
