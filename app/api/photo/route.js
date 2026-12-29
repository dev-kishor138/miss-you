import { readFile } from "node:fs/promises";
import path from "node:path";
import { isAuthed } from "../../auth";

const root = path.join(process.cwd(), "private");
const memoriesDir = path.resolve(root, "memories");

const STATIC_FILES = {
  particle: [
    { file: path.join(root, "particle.png"), type: "image/png" },
    { file: path.join(root, "particle.jpg"), type: "image/jpeg" },
  ],
  string: [{ file: path.join(root, "string.png"), type: "image/png" }],
  face: [{ file: path.join(root, "face.jpg"), type: "image/jpeg" }],
};

const SAFE_MEMORY_NAME = /^[a-zA-Z0-9._-]+\.(jpe?g|png|webp)$/i;

function contentTypeFor(name) {
  const ext = path.extname(name).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function GET(req) {
  if (!(await isAuthed())) return new Response("Unauthorized", { status: 401 });
  const name = new URL(req.url).searchParams.get("name") || "";

  let candidates = STATIC_FILES[name];
  if (
    !candidates &&
    SAFE_MEMORY_NAME.test(name) &&
    !name.includes("..") &&
    path.basename(name) === name
  ) {
    const resolved = path.resolve(memoriesDir, name);
    if (resolved.startsWith(memoriesDir + path.sep)) {
      candidates = [{ file: resolved, type: contentTypeFor(name) }];
    }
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
