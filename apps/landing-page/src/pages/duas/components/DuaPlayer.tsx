import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { duaLineAt, duaLineStart, localizedNumber, type DuaRecitation } from "@pray-times/core";
import { PlayerBar } from "../../../components/PlayerBar";
import { useLocale } from "../../../i18n/useLocale";
import { useReciterStore } from "../../../stores/reciter";

/**
 * Plays a recording of the whole dua, from the line being read.
 *
 * `line` is the one being recited, or undefined when nothing is. It belongs to
 * the reader, which marks it on the page.
 */
export function DuaPlayer({
  recitations,
  line,
  onLineChange,
  readingLine,
}: {
  recitations: readonly DuaRecitation[];
  line: number | undefined;
  onLineChange: (line: number | undefined) => void;
  /** Where the reader is now, which is where listening starts. */
  readingLine: () => number;
}) {
  const { t } = useTranslation("duas");
  const locale = useLocale();
  const favourite = useReciterStore((state) => state.duaReciter);
  const chooseDuaReciter = useReciterStore((state) => state.chooseDuaReciter);
  const recitation = recitations.find(({ reciter }) => reciter.en === favourite) ?? recitations[0]!;
  const audioRef = useRef<HTMLAudioElement>(null);
  /** Where to go, in seconds, once the recording is ready for it. */
  const pendingRef = useRef<number>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const isOpen = line !== undefined;
  const lineCount = recitation.starts.length;

  const start = (from: number) => {
    const seconds = duaLineStart(recitation, from);
    const audio = audioRef.current;
    if (audio && !audio.error && audio.readyState >= audio.HAVE_METADATA) {
      audio.currentTime = seconds;
    } else {
      pendingRef.current = seconds;
    }
    setHasFailed(false);
    onLineChange(from);
    setIsPlaying(true);
  };
  const stop = () => {
    setHasFailed(false);
    setIsPlaying(false);
    onLineChange(undefined);
  };
  const fail = () => {
    setIsPlaying(false);
    setHasFailed(true);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isOpen) return;
    if (!isPlaying) {
      audio.pause();
      return;
    }
    // Only an element that failed needs this, or trying again would do nothing.
    if (audio.error) audio.load();
    audio.play().catch((error: unknown) => {
      // Going on to another reciter interrupts this one, which is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) fail();
    });
  }, [isOpen, isPlaying, recitation.url]);

  return (
    <PlayerBar
      position={
        isOpen
          ? t("recitedLine", {
              value: localizedNumber(line + 1, locale),
              total: localizedNumber(lineCount, locale),
            })
          : undefined
      }
      isPlaying={isPlaying}
      hasFailed={hasFailed}
      onStart={() => start(readingLine())}
      onPlay={() => {
        if (hasFailed && isOpen) start(line);
        else setIsPlaying(true);
      }}
      onPause={() => setIsPlaying(false)}
      onStop={stop}
      previous={{
        label: t("previousLine"),
        onClick: isOpen && line > 0 ? () => start(line - 1) : undefined,
      }}
      next={{
        label: t("nextLine"),
        onClick: isOpen && line < lineCount - 1 ? () => start(line + 1) : undefined,
      }}
      reciters={recitations.map(({ id, reciter }) => ({ id, name: reciter[locale] }))}
      reciterId={recitation.id}
      onReciterChange={(id) => {
        const chosen = recitations.find((candidate) => candidate.id === id);
        if (!chosen) return;
        chooseDuaReciter(chosen.reciter.en);
        setHasFailed(false);
        // The same line, wherever the other reciter gets to it.
        if (isOpen) pendingRef.current = duaLineStart(chosen, line);
      }}
    >
      {isOpen ? (
        <audio
          ref={audioRef}
          src={recitation.url}
          onLoadedMetadata={(event) => {
            if (pendingRef.current !== undefined)
              event.currentTarget.currentTime = pendingRef.current;
            pendingRef.current = undefined;
          }}
          onTimeUpdate={(event) => {
            const audio = event.currentTarget;
            // Until it has got where it was sent, the time says nothing about the line.
            if (pendingRef.current !== undefined || audio.seeking) return;
            onLineChange(duaLineAt(recitation, audio.currentTime));
          }}
          onEnded={stop}
          onError={fail}
          // The headset and the system can pause and resume it too.
          onPause={(event) => {
            const audio = event.currentTarget;
            if (!audio.ended && pendingRef.current === undefined) setIsPlaying(false);
          }}
          onPlay={() => setIsPlaying(true)}
        />
      ) : null}
    </PlayerBar>
  );
}
