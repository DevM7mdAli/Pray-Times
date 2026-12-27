"use no memo";
import { TextWidget } from "react-native-android-widget";
import { ScheduleList, WidgetCard, textAlignFor, type AndroidWidgetProps } from "./parts";
import { resolveWidgetState } from "./payload";
import { widgetColors } from "./theme";

/** The day's prayers alone, in the small size. */
export function TodayTimesWidget({ payload, height }: AndroidWidgetProps) {
  const { activeDay, nextPrayer: next } = resolveWidgetState(payload);

  return (
    <WidgetCard padding={9}>
      <TextWidget
        maxLines={1}
        text={payload.cityName}
        truncate="END"
        style={{
          width: "match_parent",
          fontSize: height >= 180 ? 13 : 11,
          fontWeight: "700",
          color: widgetColors.accent,
          textAlign: textAlignFor(payload),
          paddingHorizontal: 8,
          paddingTop: 4,
          paddingBottom: 2,
        }}
      />
      <ScheduleList
        payload={payload}
        rows={activeDay.prayers.map(({ key, name, time }) => ({
          id: key,
          kind: "prayer",
          name,
          time,
          isNext: !next?.isTomorrow && key === next?.key,
        }))}
        size={height >= 180 ? 14 : 12}
      />
    </WidgetCard>
  );
}
