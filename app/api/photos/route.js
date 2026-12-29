import { readdir } from "node:fs/promises";
import path from "node:path";
import { isAuthed } from "../../auth";

const SAFE_MEMORY_NAME = /^[a-zA-Z0-9._-]+\.(jpe?g|png|webp)$/i;

export async function GET() {
  if (!(await isAuthed())) return new Response("Unauthorized", { status: 401 });
  const files = await readdir(path.join(process.cwd(), "private", "memories"));
  return Response.json(files.filter((f) => SAFE_MEMORY_NAME.test(f) && !f.includes("..")).sort());
}
