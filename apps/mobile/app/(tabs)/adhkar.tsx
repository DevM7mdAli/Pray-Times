import { AdhkarContents } from "@/features/adhkar/contents";
import { DuaContents } from "@/features/duas/contents";
import { useReadsDuas } from "@/features/duas/duas";

/** The book, or the duas in its place where the method is one that reads them. */
export default function AdhkarScreen() {
  return useReadsDuas() ? <DuaContents /> : <AdhkarContents />;
}
