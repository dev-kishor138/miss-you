import { redirect } from "next/navigation";
import { config } from "../../config";
import { isAuthed } from "../auth";
import Portrait from "./Portrait";

export default async function ParticlePage() {
  if (!(await isAuthed())) redirect("/");
  return <Portrait intro={config.particle.intro} message={config.particle.message} />;
}
