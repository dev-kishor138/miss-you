import { redirect } from "next/navigation";
import { config } from "../../config";
import { isAuthed } from "../auth";
import Magic from "./Magic";

export default async function MagicPage() {
  if (!(await isAuthed())) redirect("/");
  return <Magic name={config.magic.name} intro={config.magic.intro} />;
}
