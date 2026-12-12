import Workspace from "@/components/workspace";
import { dateKey } from "@/lib/journal";

export default function Demo() {
  return <Workspace account={null} initialDay={dateKey(new Date())} />;
}
