import { useEffect, useRef, useState } from "react";
import { setAudioModeAsync, useAudioPlayer, type AudioStatus } from "expo-audio";
import { useTranslation } from "react-i18next";
import { duaLineAt, duaLineStart, localizedNumber, type DuaRecitation } from "@pray-times/core";
import { PlayerBar } from "@/components/player-bar";
import { usePreferencesStore } from "@/store/preferences-store";
import { useReciterStore } from "@/store/reciter-store";

/** How long after its place, in seconds, a recording still counts as sent there. */
const ARRIVED = 2;

/**
 * Plays a recording of the whole dua, from the line being read, and goes on with
 * the screen locked.
 *
 * `line` is the one being recited, or undefined when nothing is. It belongs to
 * the reader, which marks it on the page.
 */
export function DuaPlayer({
  line,
  onLineChange,
  readingLine,
  recitations,
  title,
}: {
  line: number | undefined;
  onLineChange: (line: number | undefined) => void;
  /** Where the reader is now, which is where listening starts. */
  readingLine: () => number;
  recitations: readonly DuaRecitation[];
  title: string;
}) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  const favourite = useReciterStore((state) => state.duaReciter);
  const chooseDuaReciter = useReciterStore((state) => state.chooseDuaReciter);
  const recitation = recitations.find(({ reciter }) => reciter.en === favourite) ?? recitations[0]!;
  // Often enough to mark a short line while it is recited.
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  /** Where the recording was sent, in seconds, until it gets there. */
  const target = useRef<number>(undefined);
  /** Whether it has been heard since, so that its silence means it was paused elsewhere. */
  const isHeard = useRef(false);

  const isOpen = line !== undefined;
  const lineCount = recitation.starts.length;

  // Exact, because the players otherwise settle for a place nearby.
  const seek = (seconds: number) => void player.seekTo(seconds, 0, 0).catch(() => undefined);

  const send = (next: number, by: DuaRecitation) => {
    isHeard.current = false;
    target.current = duaLineStart(by, next);
    setHasFailed(false);
    onLineChange(next);
  };

  const play = () => {
    player.play();
    setIsPlaying(true);
  };

  const load = (next: number, by: DuaRecitation) => {
    send(next, by);
    player.replace(by.url);
    player.setActiveForLockScreen(true, { title, artist: by.reciter[locale] });
  };

  const goTo = (next: number) => {
    if (hasFailed) {
      load(next, recitation);
    } else {
      send(next, recitation);
      if (player.isLoaded) seek(duaLineStart(recitation, next));
    }
    play();
  };

  const start = async () => {
    const from = readingLine();
    await setAudioModeAsync({
      interruptionMode: "doNotMix",
      playsInSilentMode: true,
      shouldPlayInBackground: true,
    });
    load(from, recitation);
    play();
  };

  const pause = () => {
    isHeard.current = false;
    player.pause();
    setIsPlaying(false);
  };

  const stop = () => {
    pause();
    setHasFailed(false);
    target.current = undefined;
    player.setActiveForLockScreen(false);
    onLineChange(undefined);
  };

  const choose = (id: string) => {
    const chosen = recitations.find((candidate) => candidate.id === id);
    if (!chosen) return;
    chooseDuaReciter(chosen.reciter.en);
    if (!isOpen) return;
    // The same line, wherever the other reciter gets to it.
    load(line, chosen);
    if (isPlaying) play();
  };

  const onStatus = (status: AudioStatus) => {
    if (!isOpen) return;
    if (status.error) {
      isHeard.current = false;
      setIsPlaying(false);
      setHasFailed(true);
      return;
    }
    if (target.current !== undefined) {
      if (!status.isLoaded) return;
      const past = status.currentTime - target.current;
      if (past < -0.5 || past > ARRIVED) {
        seek(target.current);
        return;
      }
      target.current = undefined;
    }
    if (status.didJustFinish) {
      stop();
      return;
    }
    if (status.playing) {
      isHeard.current = true;
      setIsPlaying(true);
    } else if (isHeard.current && !status.isBuffering) {
      // A headset, a call or the lock screen paused it.
      setIsPlaying(false);
    }
    onLineChange(duaLineAt(recitation, status.currentTime));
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

  return (
    <PlayerBar
      hasFailed={hasFailed}
      isPlaying={isPlaying}
      next={{
        label: t("duasNextLine"),
        onPress: isOpen && line < lineCount - 1 ? () => goTo(line + 1) : undefined,
      }}
      onPause={pause}
      onPlay={() => {
        if (hasFailed && isOpen) goTo(line);
        else play();
      }}
      onReciterChange={choose}
      onStart={() => void start()}
      onStop={stop}
      position={
        isOpen
          ? t("duasRecitedLine", {
              total: localizedNumber(lineCount, locale),
              value: localizedNumber(line + 1, locale),
            })
          : undefined
      }
      previous={{
        label: t("duasPreviousLine"),
        onPress: isOpen && line > 0 ? () => goTo(line - 1) : undefined,
      }}
      reciterId={recitation.id}
      reciters={recitations.map(({ id, reciter }) => ({ id, name: reciter[locale] }))}
    />
  );
}
