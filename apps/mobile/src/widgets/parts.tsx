"use no memo";
import type { ReactNode } from "react";
import { formatRemainingTime } from "@pray-times/core";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { widgetLabel } from "./labels";
import type { WidgetPayload, WidgetPrayerEntry, WidgetTimelineEntry } from "./payload";
import { widgetColors } from "./theme";

type NextPrayer = WidgetPrayerEntry & { isTomorrow: boolean };

/** What every widget is drawn from. `height` is the space the launcher gave it, in dp. */
export type AndroidWidgetProps = { payload: WidgetPayload; height: number };

/** Android widgets have no layout direction of their own, so columns are reversed by hand. */
export function inReadingOrder(isRtl: boolean, columns: ReactNode[]) {
  return isRtl ? [...columns].reverse() : columns;
}

export function textAlignFor(payload: WidgetPayload) {
  return payload.isRtl ? "right" : "left";
}

export function remainingLabel(payload: WidgetPayload, next: NextPrayer, now: number) {
  const minutes = Math.max(0, Math.ceil((next.timestampMs - now) / 60_000));
  return formatRemainingTime(minutes, payload.locale);
}

export function nextPrayerLabel(payload: WidgetPayload, next: NextPrayer | undefined) {
  return widgetLabel(payload.locale, next?.isTomorrow ? "nextPrayerTomorrow" : "nextPrayer");
}

/**
 * The white rounded card every widget sits on. Only use `spread` when no child is flexible: the
 * library does it with stretching spacers, which would take room from that child.
 */
export function WidgetCard({
  children,
  direction = "column",
  padding = 16,
  spread = false,
}: {
  children: ReactNode;
  direction?: "column" | "row";
  padding?: number;
  spread?: boolean;
}) {
  return (
    <FlexWidget
      accessibilityLabel="Pray Times"
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: direction,
        justifyContent: spread ? "space-between" : "flex-start",
        alignItems: direction === "row" ? "center" : undefined,
        backgroundColor: widgetColors.surface,
        borderRadius: 22,
        padding,
      }}
    >
      {children}
    </FlexWidget>
  );
}

type ScheduleRowEntry = Pick<WidgetTimelineEntry, "kind" | "name" | "time" | "iqamahTime"> & {
  id: string;
  isNext: boolean;
};

/** Schedule lines sharing out all the height that is left. */
export function ScheduleList({
  payload,
  rows,
  size,
}: {
  payload: WidgetPayload;
  rows: ScheduleRowEntry[];
  size: number;
}) {
  return (
    <FlexWidget style={{ flex: 1, flexDirection: "column", width: "match_parent" }}>
      {rows.map((row) => (
        <ScheduleRow key={row.id} payload={payload} row={row} size={size} />
      ))}
    </FlexWidget>
  );
}

/** One line of a schedule. The next prayer is filled, as on the app's Today screen. */
function ScheduleRow({
  payload,
  row,
  size,
}: {
  payload: WidgetPayload;
  row: ScheduleRowEntry;
  size: number;
}) {
  const { isNext } = row;
  const isPrayer = row.kind === "prayer";
  const name = (
    <FlexWidget key="name" style={{ flex: 1 }}>
      <TextWidget
        maxLines={1}
        text={row.name}
        truncate="END"
        style={{
          width: "match_parent",
          fontSize: size,
          fontWeight: isPrayer ? "700" : "normal",
          color: isNext ? widgetColors.nur : isPrayer ? widgetColors.layl : widgetColors.ink,
          textAlign: textAlignFor(payload),
        }}
      />
    </FlexWidget>
  );
  const separator = row.iqamahTime ? (
    <TextWidget
      key="separator"
      text="·"
      style={{
        fontSize: size - 1,
        marginHorizontal: 4,
        color: isNext ? widgetColors.raml : widgetColors.ink,
      }}
    />
  ) : null;
  const iqamah = row.iqamahTime ? (
    <TextWidget
      key="iqamah"
      text={row.iqamahTime}
      style={{
        fontSize: size - 1,
        fontWeight: "700",
        color: isNext ? widgetColors.raml : widgetColors.accent,
      }}
    />
  ) : null;
  const time = (
    <TextWidget
      key="time"
      text={row.time}
      style={{
        fontSize: size - 1,
        fontWeight: isNext ? "700" : "normal",
        color: isNext ? widgetColors.raml : widgetColors.ink,
      }}
    />
  );

  return (
    <FlexWidget
      style={{
        flex: 1,
        flexDirection: "row",
        width: "match_parent",
        alignItems: "center",
        paddingHorizontal: 8,
        borderRadius: 9,
        backgroundColor: isNext ? widgetColors.layl : undefined,
      }}
    >
      {inReadingOrder(payload.isRtl, [name, time, separator, iqamah])}
    </FlexWidget>
  );
}
