"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { WidgetCard, inReadingOrder, textAlignFor, type AndroidWidgetProps } from "./parts";
import { resolveWidgetState } from "./payload";
import { widgetColors } from "./theme";

/** Today's Hijri date, with the next prayer beneath it. */
export function HijriDateWidget({ payload, height }: AndroidWidgetProps) {
  const { activeDay, nextPrayer: next } = resolveWidgetState(payload);
  const textAlign = textAlignFor(payload);
  const isTall = height >= 180;
  const hijri = activeDay.hijri;

  return (
    <WidgetCard spread>
      <FlexWidget style={{ flexDirection: "column", width: "match_parent" }}>
        {hijri ? (
          <TextWidget
            text={hijri.day}
            style={{
              width: "match_parent",
              fontSize: isTall ? 48 : 34,
              fontWeight: "700",
              color: widgetColors.layl,
              textAlign,
            }}
          />
        ) : null}
        <TextWidget
          maxLines={2}
          text={hijri?.month ?? activeDay.hijriDate ?? payload.hijriDate}
          truncate="END"
          style={{
            width: "match_parent",
            fontSize: isTall ? 19 : 15,
            fontWeight: "700",
            color: widgetColors.accent,
            textAlign,
          }}
        />
        {hijri ? (
          <TextWidget
            text={hijri.year}
            style={{
              width: "match_parent",
              fontSize: isTall ? 13 : 11,
              color: widgetColors.ink,
              textAlign,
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
          {inReadingOrder(payload.isRtl, [
            <FlexWidget key="name" style={{ flex: 1 }}>
              <TextWidget
                maxLines={1}
                text={next.name}
                truncate="END"
                style={{
                  width: "match_parent",
                  fontSize: 12,
                  fontWeight: "700",
                  color: widgetColors.layl,
                  textAlign,
                }}
              />
            </FlexWidget>,
            <TextWidget
              key="time"
              text={next.time}
              style={{ fontSize: 12, color: widgetColors.ink }}
            />,
          ])}
        </FlexWidget>
      ) : null}
    </WidgetCard>
  );
}
