import { requestWidgetUpdate } from "react-native-android-widget";
import type { WidgetPayload } from "./payload";
import { androidWidgets } from "./registry";

/** Pushes a fresh render to any home-screen instances while the app is foregrounded. */
export async function pushAndroidWidgetUpdate(payload: WidgetPayload) {
  for (const [widgetName, Widget] of Object.entries(androidWidgets)) {
    await requestWidgetUpdate({
      widgetName,
      renderWidget: ({ height }) => <Widget height={height} payload={payload} />,
    });
  }
}
