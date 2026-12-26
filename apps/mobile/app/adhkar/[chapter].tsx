import { useLocalSearchParams } from "expo-router";
import { ChapterReader } from "@/features/adhkar/chapter-reader";
import { useReadsDuas } from "@/features/duas/duas";
import { DuaReader } from "@/features/duas/reader";

export default function AdhkarChapterScreen() {
  const { chapter } = useLocalSearchParams<{ chapter: string }>();
  return useReadsDuas() ? <DuaReader id={chapter} /> : <ChapterReader id={chapter} />;
}
