import type { QuranSurahInfo } from "./quran.js";

/**
 * Listening to the Quran, one recording per ayah.
 *
 * The recordings are streamed from the Al Quran Cloud CDN, which offers them to
 * apps for personal and educational use. They remain the reciters' own.
 */

const AUDIO_URL = "https://cdn.islamic.network/quran/audio";

export const RECITATION_SOURCE_URL = "https://alquran.cloud";

export type Reciter = {
  /** The provider's edition. */
  id: string;
  bitrate: number;
  name: string;
  nameAr: string;
  /** Set when the recording of a surah's first ayah opens with the basmala. */
  recitesBasmala?: true;
};

/** Every one of these recites Hafs from Asim, as the text on the page is written. */
export const RECITERS = [
  { id: "ar.alafasy", bitrate: 128, name: "Mishary Alafasy", nameAr: "مشاري العفاسي" },
  { id: "ar.husary", bitrate: 128, name: "Mahmoud Al-Husary", nameAr: "محمود خليل الحصري" },
  { id: "ar.minshawi", bitrate: 128, name: "Mohamed Al-Minshawi", nameAr: "محمد صديق المنشاوي" },
  {
    id: "ar.abdulbasitmurattal",
    bitrate: 64,
    name: "Abdul Basit Abdus-Samad",
    nameAr: "عبد الباسط عبد الصمد",
  },
  {
    id: "ar.abdurrahmaansudais",
    bitrate: 64,
    name: "Abdurrahman As-Sudais",
    nameAr: "عبد الرحمن السديس",
  },
  {
    id: "ar.mahermuaiqly",
    bitrate: 128,
    name: "Maher Al-Muaiqly",
    nameAr: "ماهر المعيقلي",
  },
  {
    id: "ar.parhizgar",
    bitrate: 48,
    name: "Shahriar Parhizgar",
    nameAr: "شهريار برهيزكار",
    recitesBasmala: true,
  },
] as const satisfies readonly Reciter[];

export const DEFAULT_RECITER: Reciter = RECITERS[0];

/** The reciter with this id, or the default when a saved one is no longer offered. */
export function reciterById(id: unknown): Reciter {
  return RECITERS.find((reciter) => reciter.id === id) ?? DEFAULT_RECITER;
}

/** Stands for the basmala before a surah's first ayah, which has no number of its own. */
export const BASMALA = 0;

const FATIHAH = 1;
const TAWBAH = 9;

/** What to play to hear a surah from an ayah on: before the first one comes the basmala. */
export function recitationStart(surah: number, ayah: number, reciter: Reciter): number {
  const hasBasmala = surah !== FATIHAH && surah !== TAWBAH && !reciter.recitesBasmala;
  return ayah <= 1 && hasBasmala ? BASMALA : Math.max(1, ayah);
}

/** The recording of an ayah. The provider numbers them through the whole Quran. */
export function recitationUrl(
  reciter: Reciter,
  surahs: readonly QuranSurahInfo[],
  surah: number,
  ayah: number
): string {
  const before = surahs
    .filter(({ number }) => number < surah)
    .reduce((sum, { ayahCount }) => sum + ayahCount, 0);
  // The basmala is the first ayah of Al-Fatihah.
  const number = ayah === BASMALA ? 1 : before + ayah;
  return `${AUDIO_URL}/${reciter.bitrate}/${reciter.id}/${number}.mp3`;
}
