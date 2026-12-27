"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { widgetLabel } from "./labels";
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

export function NextPrayerMediumWidget({ payload, height }: AndroidWidgetProps) {
  const now = Date.now();
  const { activeDay, nextPrayer: next } = resolveWidgetState(payload, now);
  const textAlign = textAlignFor(payload);

  const isTall = height >= 180;

  const nextBlock = (
    <FlexWidget
      key="next"
      style={{ flexDirection: "column", width: isTall ? 126 : 112, justifyContent: "center" }}
    >
      <TextWidget
        text={nextPrayerLabel(payload, next)}
        style={{
          width: "match_parent",
          fontSize: isTall ? 12 : 11,
          fontWeight: "700",
          color: widgetColors.accent,
          textAlign,
        }}
      />
      <TextWidget
        maxLines={1}
        text={next?.name ?? "—"}
        truncate="END"
        style={{
          width: "match_parent",
          fontSize: isTall ? 25 : 19,
          fontWeight: "700",
          color: widgetColors.layl,
          textAlign,
          marginTop: 2,
        }}
      />
      <TextWidget
        text={next?.time ?? ""}
        style={{
          width: "match_parent",
          fontSize: isTall ? 18 : 14,
          color: widgetColors.accent,
          textAlign,
          marginTop: 2,
        }}
      />
      {next?.iqamahTime ? (
        <TextWidget
          text={`${widgetLabel(payload.locale, "iqamah")} ${next.iqamahTime}`}
          style={{
            width: "match_parent",
            fontSize: 10,
            color: widgetColors.ink,
            textAlign,
            marginTop: 2,
          }}
        />
      ) : null}
      {next ? (
        <TextWidget
          text={remainingLabel(payload, next, now)}
          style={{
            width: "match_parent",
            fontSize: isTall ? 14 : 12,
            fontWeight: "700",
            color: widgetColors.ink,
            textAlign,
            marginTop: 6,
          }}
        />
      ) : null}
    </FlexWidget>
  );

  const divider = (
    <FlexWidget
      key="divider"
      style={{
        width: 1,
        height: "match_parent",
        backgroundColor: widgetColors.line,
        marginHorizontal: 9,
      }}
    />
  );

  const schedule = (
    <FlexWidget key="schedule" style={{ flex: 1, height: "match_parent" }}>
      <ScheduleList
        payload={payload}
        rows={dayRows(activeDay).map((row) => ({
          ...row,
          isNext: !next?.isTomorrow && row.prayerKey !== undefined && row.prayerKey === next?.key,
        }))}
        size={isTall ? 13 : 11}
      />
    </FlexWidget>
  );

  return (
    <WidgetCard direction="row" padding={14}>
      {inReadingOrder(payload.isRtl, [nextBlock, divider, schedule])}
    </WidgetCard>
  );
}
