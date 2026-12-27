import { useState } from "react";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "@/components/primitives";
import { useAppDirection } from "@/lib/direction";

const ICONS = {
  play: "M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  skip: "M5 5v14l11-7zM17 5h2.5v14H17z",
  close:
    "m7.4 6 4.6 4.6L16.6 6 18 7.4 13.4 12l4.6 4.6-1.4 1.4-4.6-4.6L7.4 18 6 16.6l4.6-4.6L6 7.4z",
};

function IconButton({
  icon,
  isDisabled = false,
  isFlipped = false,
  label,
  onPress,
}: {
  icon: keyof typeof ICONS;
  isDisabled?: boolean;
  isFlipped?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      className={`size-11 items-center justify-center ${isDisabled ? "opacity-40" : ""}`}
      disabled={isDisabled}
      onPress={onPress}
    >
      <Svg
        height={24}
        style={isFlipped ? { transform: [{ scaleX: -1 }] } : undefined}
        viewBox="0 0 24 24"
        width={24}
      >
        <Path d={ICONS[icon]} fill="#f5f8ff" />
      </Svg>
    </Pressable>
  );
}

/** Marks what can be listened to: gold on the navy bar, a deeper gold on a light page. */
export function PlayMark({ isOnLight = false, size }: { isOnLight?: boolean; size: number }) {
  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      <Path d={ICONS.play} fill={isOnLight ? "#85611c" : "#f2d6a2"} />
    </Svg>
  );
}

type Named = { id: string; name: string };

function ReciterList({
  chosenId,
  onChoose,
  reciters,
}: {
  chosenId: string;
  onChoose: (id: string) => void;
  reciters: readonly Named[];
}) {
  return (
    <View accessibilityRole="radiogroup" className="border-nur/10 mb-1 border-b pb-1">
      {reciters.map(({ id, name }) => (
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: id === chosenId }}
          className="min-h-11 justify-center px-2"
          key={id}
          onPress={() => onChoose(id)}
        >
          <Text
            align="auto"
            className={`text-15 ${id === chosenId ? "text-raml font-bold" : "text-nur"}`}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

type Step = { label: string; onPress?: () => void };

/** The controls at the foot of a text that can be listened to. */
export function PlayerBar({
  hasFailed,
  isPlaying,
  next,
  onPause,
  onPlay,
  onReciterChange,
  onStart,
  onStop,
  position,
  previous,
  reciterId,
  reciters,
}: {
  hasFailed: boolean;
  isPlaying: boolean;
  next: Step;
  onPause: () => void;
  onPlay: () => void;
  onReciterChange: (id: string) => void;
  onStart: () => void;
  onStop: () => void;
  /** What is being recited, or undefined when nothing is. */
  position: string | undefined;
  previous: Step;
  reciterId: string;
  reciters: readonly Named[];
}) {
  const { t } = useTranslation();
  const { isRtl } = useAppDirection();
  const insets = useSafeAreaInsets();
  const [isChoosing, setIsChoosing] = useState(false);
  const isOpen = position !== undefined;
  const reciterName = reciters.find(({ id }) => id === reciterId)?.name;

  return (
    <View
      accessibilityLabel={t("quranPlayer")}
      className="bg-layl px-3 pt-1"
      style={{ paddingBottom: Math.max(insets.bottom, 4) }}
    >
      {isChoosing ? (
        <ReciterList
          chosenId={reciterId}
          onChoose={(id) => {
            setIsChoosing(false);
            if (id !== reciterId) onReciterChange(id);
          }}
          reciters={reciters}
        />
      ) : null}
      <View className="flex-row items-center justify-between gap-2">
        {isOpen ? (
          <View className="flex-row items-center">
            <IconButton
              icon="skip"
              isDisabled={!previous.onPress}
              isFlipped={!isRtl}
              label={previous.label}
              onPress={() => previous.onPress?.()}
            />
            <IconButton
              icon={isPlaying ? "pause" : "play"}
              label={t(isPlaying ? "quranPause" : "quranResume")}
              onPress={isPlaying ? onPause : onPlay}
            />
            <IconButton
              icon="skip"
              isDisabled={!next.onPress}
              isFlipped={isRtl}
              label={next.label}
              onPress={() => next.onPress?.()}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            className="min-h-11 flex-row items-center gap-2 px-2"
            onPress={onStart}
          >
            <PlayMark size={20} />
            <Text className="text-raml font-bold">{t("quranRecite")}</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityLabel={`${t("quranReciter")}: ${reciterName}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: isChoosing }}
          className="min-h-11 flex-1 items-end justify-center px-2"
          onPress={() => setIsChoosing(!isChoosing)}
        >
          <Text className="text-13 text-nur" numberOfLines={1}>
            {reciterName} {isChoosing ? "▾" : "▴"}
          </Text>
          {isOpen ? <Text className="text-11 text-muted">{position}</Text> : null}
        </Pressable>
        {isOpen ? (
          <IconButton icon="close" label={t("quranStopReciting")} onPress={onStop} />
        ) : null}
      </View>
      {hasFailed ? (
        <Text accessibilityRole="alert" align="auto" className="text-13 text-raml px-2 pb-2">
          {t("quranReciteError")}
        </Text>
      ) : null}
    </View>
  );
}
