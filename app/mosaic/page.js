import { redirect } from "next/navigation";
import { config } from "../../config";
import { isAuthed } from "../auth";
import Mosaic from "./Mosaic";

export default async function MosaicPage() {
  if (!(await isAuthed())) redirect("/");
  return <Mosaic intro={config.mosaic.intro} message={config.mosaic.message} />;
}
