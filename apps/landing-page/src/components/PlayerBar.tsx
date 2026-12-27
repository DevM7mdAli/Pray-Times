import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CloseIcon, PauseIcon, PlayIcon, SkipIcon } from "./icons";

const BUTTON =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-11 border-0 bg-transparent text-nur hover:bg-nur/10 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

/** The controls at the foot of a text that can be listened to. `children` is its sound. */
export function PlayerBar({
  position,
  isPlaying,
  hasFailed,
  onStart,
  onPlay,
  onPause,
  onStop,
  previous,
  next,
  reciters,
  reciterId,
  onReciterChange,
  children,
}: {
  /** What is being recited, or undefined when nothing is. */
  position: string | undefined;
  isPlaying: boolean;
  hasFailed: boolean;
  onStart: () => void;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  previous: { label: string; onClick?: () => void };
  next: { label: string; onClick?: () => void };
  reciters: readonly { id: string; name: string }[];
  reciterId: string;
  onReciterChange: (id: string) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation("quran");
  const isOpen = position !== undefined;
  return (
    <section
      className="sticky bottom-3 z-10 mt-8 rounded-20 border border-nur/[0.13] bg-layl-raised px-3 py-2 shadow-lg"
      aria-label={t("player")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {isOpen ? (
          <div className="flex items-center gap-1">
            <button
              className={BUTTON}
              type="button"
              aria-label={previous.label}
              disabled={!previous.onClick}
              onClick={previous.onClick}
            >
              <SkipIcon className="size-5 ltr:rotate-180" />
            </button>
            <button
              className={BUTTON}
              type="button"
              aria-label={t(isPlaying ? "pause" : "resume")}
              onClick={isPlaying ? onPause : onPlay}
            >
              {isPlaying ? <PauseIcon className="size-6" /> : <PlayIcon className="size-6" />}
            </button>
            <button
              className={BUTTON}
              type="button"
              aria-label={next.label}
              disabled={!next.onClick}
              onClick={next.onClick}
            >
              <SkipIcon className="size-5 rtl:rotate-180" />
            </button>
            <span className="px-2 text-13 text-muted">{position}</span>
          </div>
        ) : (
          <button
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent px-2 font-bold text-raml hover:text-raml-pale"
            type="button"
            onClick={onStart}
          >
            <PlayIcon className="size-5" />
            {t("recite")}
          </button>
        )}
        {/* On a phone this takes a row of its own when the reciter's name would not fit. */}
        <div className="flex min-w-0 items-center gap-1 max-mobile:grow max-mobile:basis-40">
          <label className="sr-only" htmlFor="reciter-select">
            {t("reciter")}
          </label>
          <select
            className="min-h-11 min-w-0 rounded-11 border border-nur/[0.18] bg-layl-soft px-2.5 text-13 text-nur [--arrow:var(--arrow-light)] max-mobile:flex-1"
            id="reciter-select"
            value={reciterId}
            onChange={(event) => onReciterChange(event.target.value)}
          >
            {reciters.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          {isOpen ? (
            <button
              className={BUTTON}
              type="button"
              aria-label={t("stopReciting")}
              onClick={onStop}
            >
              <CloseIcon className="size-5" />
            </button>
          ) : null}
        </div>
      </div>
      <p className="m-0 px-2 text-13 text-raml" role="alert">
        {hasFailed ? t("reciteError") : null}
      </p>
      {children}
    </section>
  );
}
