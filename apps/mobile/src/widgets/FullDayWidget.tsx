"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import {
  ScheduleList,
  WidgetCard,
  inReadingOrder,
  nextPrayerLabel,
  remainingLabel,
  textAlignFor,
  type AndroidWidgetProps,
} from "./parts";
import { dayRows, resolveWidgetState } from "./payload";
import { widgetColors } from "./theme";

/** The app's Today screen on one card: the next prayer, then the whole day. */
export function FullDayWidget({ payload, height }: AndroidWidgetProps) {
  const now = Date.now();
  const { activeDay, nextPrayer: next } = resolveWidgetState(payload, now);
  const textAlign = textAlignFor(payload);
  const isTall = height >= 380;
  const oppositeAlign = payload.isRtl ? "left" : "right";

  const heading = inReadingOrder(payload.isRtl, [
    <FlexWidget key="city" style={{ flex: 1 }}>
      <TextWidget
        maxLines={1}
        text={payload.cityName}
        truncate="END"
        style={{
          width: "match_parent",
          fontSize: isTall ? 16 : 14,
          fontWeight: "700",
          color: widgetColors.layl,
          textAlign,
        }}
      />
    </FlexWidget>,
    <TextWidget
      key="hijri"
      text={activeDay.hijriDate ?? payload.hijriDate}
      style={{ fontSize: isTall ? 13 : 11, color: widgetColors.ink }}
    />,
  ]);

  const panel = next
    ? inReadingOrder(payload.isRtl, [
        <FlexWidget key="name" style={{ flex: 1, flexDirection: "column" }}>
          <TextWidget
            text={nextPrayerLabel(payload, next)}
            style={{
              width: "match_parent",
              fontSize: isTall ? 13 : 11,
              fontWeight: "700",
              color: widgetColors.raml,
              textAlign,
            }}
          />
          <TextWidget
            maxLines={1}
            text={next.name}
            truncate="END"
            style={{
              width: "match_parent",
              fontSize: isTall ? 25 : 20,
              fontWeight: "700",
              color: widgetColors.nur,
              textAlign,
            }}
          />
        </FlexWidget>,
        <FlexWidget key="time" style={{ flexDirection: "column", width: 120 }}>
          <TextWidget
            text={next.time}
            style={{
              width: "match_parent",
              fontSize: isTall ? 20 : 16,
              color: widgetColors.raml,
              textAlign: oppositeAlign,
            }}
          />
          <TextWidget
            text={remainingLabel(payload, next, now)}
            style={{
              width: "match_parent",
              fontSize: isTall ? 14 : 12,
              fontWeight: "700",
              color: widgetColors.nur,
              textAlign: oppositeAlign,
              marginTop: 2,
            }}
          />
        </FlexWidget>,
      ])
    : null;

  return (
    <WidgetCard padding={14}>
      <FlexWidget
        style={{
          width: "match_parent",
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
        }}
      >
        {heading}
      </FlexWidget>
      {panel ? (
        <FlexWidget
          style={{
            width: "match_parent",
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: widgetColors.layl,
            borderRadius: 14,
            paddingHorizontal: 12,
            paddingVertical: isTall ? 14 : 8,
            marginVertical: isTall ? 10 : 6,
          }}
        >
          {panel}
        </FlexWidget>
      ) : null}
      <ScheduleList
        payload={payload}
        rows={dayRows(activeDay).map((row) => ({ ...row, isNext: false }))}
        size={isTall ? 16 : 13}
      />
    </WidgetCard>
  );
}
