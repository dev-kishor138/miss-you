import { redirect } from "next/navigation";
import { config } from "../../config";
import { isAuthed } from "../auth";
import StringArt from "./StringArt";

export default async function StringPage() {
  if (!(await isAuthed())) redirect("/");
  return <StringArt intro={config.string.intro} message={config.string.message} />;
}
