import { matchesSearch } from "./search.js";
import { localWeekday, type SupportedLocale } from "./time.js";

type Bilingual = Record<SupportedLocale, string>;

/** One phrase of a dua beside its translation. */
export type DuaLine = Bilingual & {
  /** Set when the phrase is said more than once. */
  repeat?: number;
  /** Says what to do, and is not itself recited. */
  isInstruction?: true;
  /** Given on the line that begins a named section. */
  section?: Bilingual;
};

/** One recording of the whole dua, streamed from duas.pro. */
export type DuaRecitation = {
  id: string;
  reciter: Bilingual;
  url: string;
  /** When each line begins, in milliseconds. */
  starts: number[];
};

export type Dua = {
  source: string;
  id: string;
  lines: DuaLine[];
  recitations?: DuaRecitation[];
};

export type DuaInfo = {
  id: string;
  title: Bilingual;
  /** Set when there is a recording to listen to. */
  isRecited?: true;
};

export type DuaGroup = {
  id: "duas" | "week" | "ramadan" | "eid" | "ziyarat" | "sahifa";
  duas: DuaInfo[];
};

/** The duas whose title or id has every word of the query, still in their groups. */
export function findDuas(groups: readonly DuaGroup[], query: string): DuaGroup[] {
  return groups
    .map((group) => ({
      ...group,
      duas: group.duas.filter(({ id, title }) =>
        matchesSearch(`${title.ar} ${title.en} ${id.replaceAll("-", " ")}`, query)
      ),
    }))
    .filter(({ duas }) => duas.length > 0);
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** What is recited on a DD-MM-YYYY date: the weekday's own dua and ziyarah, then the daily two. */
export function duasForDate(date: string): string[] {
  const weekday = WEEKDAYS[localWeekday(date)]!;
  return [`dua-${weekday}`, `ziyarat-${weekday}`, "dua-aahad", "dua-hujjat"];
}

/** Where to begin, in seconds, to hear a line. The first one takes in whatever comes before it. */
export function duaLineStart({ starts }: DuaRecitation, line: number): number {
  return line <= 0 ? 0 : (starts[line] ?? 0) / 1000;
}

/** A player that is sent to a line can land a moment before it. */
const LANDING_MS = 100;

/** The line being recited at a moment of the recording. */
export function duaLineAt({ starts }: DuaRecitation, seconds: number): number {
  const moment = seconds * 1000 + LANDING_MS;
  return starts.reduce((line, start, index) => (start <= moment ? index : line), 0);
}
