import { redirect } from "next/navigation";
import { config } from "../../config";
import { data } from "../../data";
import { isAuthed } from "../auth";
import Story from "./Story";

export default async function RecapPage() {
  if (!(await isAuthed())) redirect("/");
  return <Story data={data} finalMessage={config.recap.finalMessage} />;
}
