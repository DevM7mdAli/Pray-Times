"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { widgetLabel } from "./labels";
import {
  WidgetCard,
  inReadingOrder,
  nextPrayerLabel,
  remainingLabel,
  textAlignFor,
  type AndroidWidgetProps,
} from "./parts";
import { pickNextEntry } from "./payload";
import { widgetColors } from "./theme";

export function NextPrayerSmallWidget({ payload, height }: AndroidWidgetProps) {
  const now = Date.now();
  const next = pickNextEntry(payload, now);
  const textAlign = textAlignFor(payload);

  const isTall = height >= 180;

  const city = (
    <FlexWidget key="city" style={{ flex: 1 }}>
      <TextWidget
        maxLines={1}
        text={payload.cityName}
        truncate="END"
        style={{ width: "match_parent", fontSize: 11, color: widgetColors.ink, textAlign }}
      />
    </FlexWidget>
  );
  const remaining = next ? (
    <TextWidget
      key="remaining"
      text={remainingLabel(payload, next, now)}
      style={{ fontSize: 13, fontWeight: "700", color: widgetColors.layl }}
    />
  ) : null;

  return (
    <WidgetCard spread>
      <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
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
            fontSize: isTall ? 27 : 20,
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
            fontSize: isTall ? 20 : 15,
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
              fontSize: 11,
              fontWeight: "700",
              color: widgetColors.ink,
              textAlign,
              marginTop: 2,
            }}
          />
        ) : null}
      </FlexWidget>

      {next ? (
        <FlexWidget
          style={{
            width: "match_parent",
            flexDirection: "row",
            alignItems: "center",
            borderTopWidth: 1,
            borderTopColor: widgetColors.line,
            paddingTop: 8,
          }}
        >
          {inReadingOrder(payload.isRtl, [city, remaining])}
        </FlexWidget>
      ) : null}
    </WidgetCard>
  );
}
