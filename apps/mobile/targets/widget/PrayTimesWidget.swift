import SwiftUI
import WidgetKit

/// The kind of the first widget must not change, or the ones already placed on
/// people's Home Screens would disappear.
struct PrayTimesWidget: Widget {
    let kind: String = "PrayTimesWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            NextPrayerEntryView(entry: entry).widgetCard(entry)
        }
        .configurationDisplayName(WidgetLabels.galleryNextPrayer)
        .supportedFamilies([
            .systemSmall, .systemMedium, .systemLarge,
            .accessoryRectangular, .accessoryCircular, .accessoryInline,
        ])
    }
}

struct TodayTimesWidget: Widget {
    let kind: String = "TodayTimesWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            TodayTimesEntryView(entry: entry).widgetCard(entry)
        }
        .configurationDisplayName(WidgetLabels.galleryTodayTimes)
        .supportedFamilies([.systemSmall])
    }
}

struct HijriDateWidget: Widget {
    let kind: String = "HijriDateWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            HijriDateEntryView(entry: entry).widgetCard(entry)
        }
        .configurationDisplayName(WidgetLabels.galleryHijriDate)
        .supportedFamilies([.systemSmall])
    }
}
