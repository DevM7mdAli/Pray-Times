import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BASMALA,
  RECITERS,
  localizedNumber,
  recitationStart,
  recitationUrl,
  reciterById,
  type QuranSurahInfo,
} from "@pray-times/core";
import { PlayerBar } from "../../../components/PlayerBar";
import { useLocale } from "../../../i18n/useLocale";
import { useReciterStore } from "../../../stores/reciter";

/**
 * Plays the surah ayah by ayah, from the one being read to the end.
 *
 * `ayah` is the one being recited, or undefined when nothing is. It belongs to
 * the reader, which marks it on the page.
 */
export function RecitationPlayer({
  surahs,
  info,
  ayah,
  onAyahChange,
  readingAyah,
}: {
  surahs: readonly QuranSurahInfo[];
  info: QuranSurahInfo;
  ayah: number | undefined;
  onAyahChange: (ayah: number | undefined) => void;
  /** Where the reader is now, which is where listening starts. */
  readingAyah: () => number;
}) {
  const { t } = useTranslation("quran");
  const locale = useLocale();
  const reciter = reciterById(useReciterStore((state) => state.reciterId));
  const chooseReciter = useReciterStore((state) => state.chooseReciter);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const isOpen = ayah !== undefined;
  const isLast = ayah === info.ayahCount;
  const first = recitationStart(info.number, 1, reciter);
  const urlOf = (candidate: number) => recitationUrl(reciter, surahs, info.number, candidate);
  const url = isOpen ? urlOf(ayah) : undefined;

  const start = (from: number) => {
    setHasFailed(false);
    onAyahChange(from);
    setIsPlaying(true);
  };
  const stop = () => {
    setHasFailed(false);
    setIsPlaying(false);
    onAyahChange(undefined);
  };
  const fail = () => {
    setIsPlaying(false);
    setHasFailed(true);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !url) return;
    if (!isPlaying) {
      audio.pause();
      return;
    }
    // Only an element that failed needs this, or trying again would do nothing.
    if (audio.error) audio.load();
    audio.play().catch((error: unknown) => {
      // Going on to another ayah interrupts this one, which is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) fail();
    });
  }, [isPlaying, url]);

  return (
    <PlayerBar
      position={
        !isOpen
          ? undefined
          : ayah === BASMALA
            ? t("basmala")
            : t("recitedAyah", { value: localizedNumber(ayah, locale) })
      }
      isPlaying={isPlaying}
      hasFailed={hasFailed}
      onStart={() => start(recitationStart(info.number, readingAyah(), reciter))}
      onPlay={() => isOpen && start(ayah)}
      onPause={() => setIsPlaying(false)}
      onStop={stop}
      previous={{
        label: t("previousAyah"),
        onClick: isOpen && ayah > first ? () => start(ayah - 1) : undefined,
      }}
      next={{
        label: t("nextAyah"),
        onClick: isOpen && !isLast ? () => start(ayah + 1) : undefined,
      }}
      reciters={RECITERS.map(({ id, name, nameAr }) => ({
        id,
        name: locale === "ar" ? nameAr : name,
      }))}
      reciterId={reciter.id}
      onReciterChange={(id) => {
        const chosen = reciterById(id);
        chooseReciter(chosen.id);
        setHasFailed(false);
        // Their recordings do not all keep the basmala apart from the first ayah.
        if (isOpen) onAyahChange(recitationStart(info.number, ayah, chosen));
      }}
    >
      {isOpen ? (
        <audio
          ref={audioRef}
          src={url}
          onEnded={() => (isLast ? stop() : onAyahChange(ayah + 1))}
          onError={fail}
          // The headset and the system can pause and resume it too.
          onPause={(event) => {
            if (!event.currentTarget.ended) setIsPlaying(false);
          }}
          onPlay={() => setIsPlaying(true)}
        />
      ) : null}
      {/* Fetched ahead, so that one ayah follows another without a wait. */}
      {isOpen && isPlaying && !isLast ? <audio preload="auto" src={urlOf(ayah + 1)} /> : null}
    </PlayerBar>
  );
}
