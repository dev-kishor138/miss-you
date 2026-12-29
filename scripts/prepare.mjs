// photos/ folder er chobi resize kore private/ e rakhe (location data o muche jay)
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const isImage = (f) => /\.(jpe?g|png|webp)$/i.test(f);
const face = (await readdir("photos")).find((f) => /^face\./i.test(f) && isImage(f));
const all = await readdir("photos/memories");
const memories = all.filter(isImage).sort();
const skipped = all.filter((f) => !isImage(f) && !f.startsWith("."));

if (!face || memories.length === 0) {
  console.error("photos/face.jpg ar photos/memories/ e chobi rakho.");
  process.exit(1);
}

const save = (from, to, size) =>
  sharp(from).rotate().flatten({ background: "#0b0710" })
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80 }).toFile(to);

await rm("private/memories", { recursive: true, force: true });
await mkdir("private/memories", { recursive: true });
await save(path.join("photos", face), "private/face.jpg", 1200);
for (const [i, f] of memories.entries()) {
  await save(path.join("photos/memories", f), `private/memories/${i + 1}.jpg`, 1000);
}
console.log(`Done: ${memories.length} ta memory ready.`);
if (skipped.length) console.log("Bad porlo (jpg/png na):", skipped.join(", "));
