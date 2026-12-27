"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { WidgetCard, inReadingOrder, type AndroidWidgetProps } from "./parts";
import { resolveWidgetState } from "./payload";
import { widgetColors } from "./theme";

/** The day's prayers side by side, one home-screen row high. */
export function PrayerStripWidget({ payload, height }: AndroidWidgetProps) {
  const { activeDay, nextPrayer: next } = resolveWidgetState(payload);

  return (
    <WidgetCard direction="row" padding={8}>
      {inReadingOrder(
        payload.isRtl,
        activeDay.prayers.map(({ key, name, time }) => {
          const isNext = !next?.isTomorrow && key === next?.key;
          return (
            <FlexWidget
              key={key}
              style={{
                flex: 1,
                width: 0,
                height: "match_parent",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                backgroundColor: isNext ? widgetColors.layl : undefined,
              }}
            >
              <TextWidget
                maxLines={1}
                text={name}
                truncate="END"
                style={{
                  fontSize: height >= 80 ? 14 : 12,
                  fontWeight: "700",
                  color: isNext ? widgetColors.nur : widgetColors.layl,
                }}
              />
              <TextWidget
                maxLines={1}
                text={time}
                style={{
                  fontSize: height >= 80 ? 12 : 11,
                  color: isNext ? widgetColors.raml : widgetColors.ink,
                  marginTop: 2,
                }}
              />
            </FlexWidget>
          );
        })
      )}
    </WidgetCard>
  );
}
