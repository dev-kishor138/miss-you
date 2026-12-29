import { readFile } from "node:fs/promises";
import path from "node:path";
import { isAuthed } from "../../auth";

const root = path.join(process.cwd(), "private");

const STATIC_FILES = {
  particle: [
    { file: path.join(root, "particle.png"), type: "image/png" },
    { file: path.join(root, "particle.jpg"), type: "image/jpeg" },
  ],
  string: [{ file: path.join(root, "string.png"), type: "image/png" }],
  face: [{ file: path.join(root, "face.jpg"), type: "image/jpeg" }],
};

export async function GET(req) {
  if (!(await isAuthed())) return new Response("Unauthorized", { status: 401 });
  const name = new URL(req.url).searchParams.get("name") || "";

  let candidates = STATIC_FILES[name];
  if (!candidates && /^\d+\.jpg$/.test(name)) {
    candidates = [{ file: path.join(root, "memories", name), type: "image/jpeg" }];
  }
  if (!candidates) return new Response("Not found", { status: 404 });

  for (const { file, type } of candidates) {
    try {
      const data = await readFile(file);
      return new Response(data, {
        headers: { "Content-Type": type, "Cache-Control": "private, no-store" },
      });
    } catch {
      // try next candidate if available
    }
  }
  return new Response("Not found", { status: 404 });
}
