import SwiftUI
import WidgetKit

extension View {
    /// What every widget shares: its language, its direction, the tap, and the white card.
    func widgetCard(_ entry: PrayerEntry) -> some View {
        let isArabic = entry.payload?.locale == "ar"
        return self
            .environment(\.layoutDirection, (entry.payload?.isRtl ?? false) ? .rightToLeft : .leftToRight)
            // The countdown is written by iOS, so it has to be told to use Arabic digits.
            .environment(\.locale, Locale(identifier: isArabic ? "ar_SA@numbers=arab" : "en"))
            .widgetURL(URL(string: "praytimes://"))
            .containerBackground(Color("surface"), for: .widget)
    }
}

extension PrayerRow {
    var date: Date { Date(timeIntervalSince1970: timestampMs / 1000) }
}

/// The navy fill behind the next prayer. A tinted or clear Home Screen draws every
/// colour as one, which would hide the text on it, so there the fill is only a trace.
struct NextFill: View {
    let cornerRadius: CGFloat
    @Environment(\.widgetRenderingMode) private var renderingMode

    var body: some View {
        RoundedRectangle(cornerRadius: cornerRadius)
            .fill(Color("layl").opacity(renderingMode == .fullColor ? 1 : 0.15))
    }
}

/// One line of a schedule. The next prayer is filled, as on the app's Today screen.
struct ScheduleLine: View {
    let row: ScheduleRow
    let isNext: Bool
    let size: CGFloat

    private var isPrayer: Bool { row.kind == "prayer" }

    var body: some View {
        HStack(spacing: 4) {
            Text(row.name)
                .font(.system(size: size, weight: isPrayer ? .bold : .regular))
                .foregroundStyle(Color(isNext ? "nur" : isPrayer ? "layl" : "ink"))
            Spacer(minLength: 4)
            Text(row.time)
                .font(.system(size: size - 1, weight: isNext ? .bold : .regular))
                .foregroundStyle(Color(isNext ? "raml" : "ink"))
            if let iqamahTime = row.iqamahTime {
                Text("· \(iqamahTime)")
                    .font(.system(size: size - 1, weight: .bold))
                    .foregroundStyle(Color(isNext ? "raml" : "accentText"))
            }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .padding(.horizontal, 7)
        .padding(.vertical, 2)
        .background { if isNext { NextFill(cornerRadius: 7) } }
    }
}

struct Hairline: View {
    var body: some View {
        Rectangle().fill(Color("line")).frame(height: 1)
    }
}

/// Before the app has ever saved a time.
struct EmptyWidgetView: View {
    var body: some View {
        VStack(spacing: 6) {
            Text(WidgetLabels.appName)
                .font(.system(size: 15, weight: .bold))
                .foregroundStyle(Color("layl"))
            Text(WidgetLabels.openApp)
                .font(.system(size: 11))
                .foregroundStyle(Color("ink"))
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
