import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  clearAllPreloadedSources,
  preload,
  setAudioModeAsync,
  useAudioPlayer,
  type AudioStatus,
} from "expo-audio";
import { useTranslation } from "react-i18next";
import {
  BASMALA,
  RECITERS,
  localizedNumber,
  recitationStart,
  recitationUrl,
  reciterById,
  type QuranSurahInfo,
  type Reciter,
} from "@pray-times/core";
import { PlayerBar } from "@/components/player-bar";
import { surahs } from "@/features/quran/surahs";
import { usePreferencesStore } from "@/store/preferences-store";
import { useReciterStore } from "@/store/reciter-store";

/**
 * Plays the surah ayah by ayah, from the one being read to the end, and goes on
 * with the screen locked.
 *
 * `ayah` is the one being recited, or undefined when nothing is. It belongs to
 * the reader, which marks it on the page.
 */
export function RecitationPlayer({
  ayah,
  info,
  onAyahChange,
  readingAyah,
}: {
  ayah: number | undefined;
  info: QuranSurahInfo;
  onAyahChange: (ayah: number | undefined) => void;
  /** Where the reader is now, which is where listening starts. */
  readingAyah: () => number;
}) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  const reciter = reciterById(useReciterStore((state) => state.reciterId));
  const chooseReciter = useReciterStore((state) => state.chooseReciter);
  const player = useAudioPlayer(null);
  // What was asked for. The player itself stops for a moment between two ayahs.
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  /** Whether this recording has been heard, so that its silence means it was paused elsewhere. */
  const isHeard = useRef(false);

  const isOpen = ayah !== undefined;
  const isLast = ayah === info.ayahCount;
  const reciterName = (candidate: Reciter) => (locale === "ar" ? candidate.nameAr : candidate.name);

  const load = (next: number, by: Reciter) => {
    isHeard.current = false;
    setHasFailed(false);
    player.replace(recitationUrl(by, surahs, info.number, next));
    onAyahChange(next);
    // Fetched ahead, so that one ayah follows another without a wait. Not on iOS, where
    // expo-audio crashes the app when it plays what it fetched ahead.
    if (Platform.OS !== "ios" && next < info.ayahCount) {
      void preload(recitationUrl(by, surahs, info.number, next + 1)).catch(() => undefined);
    }
  };

  const play = (next: number, by = reciter) => {
    load(next, by);
    player.play();
    setIsPlaying(true);
  };

  const showOnLockScreen = (by: Reciter) =>
    player.setActiveForLockScreen(true, {
      title: t("quranSurah", { name: locale === "ar" ? info.name : info.transliteration }),
      artist: reciterName(by),
    });

  const start = async () => {
    await setAudioModeAsync({
      interruptionMode: "doNotMix",
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    });
    play(recitationStart(info.number, readingAyah(), reciter));
    showOnLockScreen(reciter);
  };

  const pause = () => {
    isHeard.current = false;
    player.pause();
    setIsPlaying(false);
  };

  const resume = () => {
    if (hasFailed && isOpen) {
      play(ayah);
      return;
    }
    player.play();
    setIsPlaying(true);
  };

  const stop = () => {
    pause();
    setHasFailed(false);
    player.setActiveForLockScreen(false);
    onAyahChange(undefined);
  };

  const choose = (id: string) => {
    const chosen = reciterById(id);
    chooseReciter(chosen.id);
    if (!isOpen) return;
    // Their recordings do not all keep the basmala apart from the first ayah.
    const from = recitationStart(info.number, ayah, chosen);
    if (isPlaying) play(from, chosen);
    else load(from, chosen);
    showOnLockScreen(chosen);
  };

  const onStatus = (status: AudioStatus) => {
    if (!isOpen) return;
    if (status.error) {
      isHeard.current = false;
      setIsPlaying(false);
      setHasFailed(true);
    } else if (status.didJustFinish) {
      if (isLast) stop();
      else play(ayah + 1);
    } else if (status.playing) {
      isHeard.current = true;
      setIsPlaying(true);
    } else if (isHeard.current && !status.isBuffering) {
      // A headset, a call or the lock screen paused it.
      setIsPlaying(false);
    }
  };
  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onStatusRef.current = onStatus;
  });
  useEffect(() => {
    const subscription = player.addListener("playbackStatusUpdate", (status) =>
      onStatusRef.current(status)
    );
    return () => subscription.remove();
  }, [player]);
  useEffect(() => () => void clearAllPreloadedSources().catch(() => undefined), []);

  return (
    <PlayerBar
      hasFailed={hasFailed}
      isPlaying={isPlaying}
      next={{
        label: t("quranNextAyah"),
        onPress: isOpen && !isLast ? () => play(ayah + 1) : undefined,
      }}
      onPause={pause}
      onPlay={resume}
      onReciterChange={choose}
      onStart={() => void start()}
      onStop={stop}
      position={
        !isOpen
          ? undefined
          : ayah === BASMALA
            ? t("quranBasmala")
            : t("quranRecitedAyah", { value: localizedNumber(ayah, locale) })
      }
      previous={{
        label: t("quranPreviousAyah"),
        onPress:
          isOpen && ayah > recitationStart(info.number, 1, reciter)
            ? () => play(ayah - 1)
            : undefined,
      }}
      reciterId={reciter.id}
      reciters={RECITERS.map((candidate) => ({ id: candidate.id, name: reciterName(candidate) }))}
    />
  );
}
