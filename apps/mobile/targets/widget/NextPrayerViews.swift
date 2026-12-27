import SwiftUI
import WidgetKit

struct NextPrayerEntryView: View {
    let entry: PrayerEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        if let payload = entry.payload, let next = entry.nextPrayer {
            let day = entry.displayDay ?? payload.today
            switch family {
            case .systemMedium:
                MediumPrayerView(payload: payload, day: day, next: next, isTomorrow: entry.nextIsTomorrow)
            case .systemLarge:
                FullDayView(payload: payload, day: day, next: next, isTomorrow: entry.nextIsTomorrow)
            case .accessoryRectangular:
                LockRectangularView(next: next)
            case .accessoryCircular:
                LockCircularView(next: next)
            case .accessoryInline:
                // Verbatim, or an Arabic name and time are laid out in the wrong order.
                Text(verbatim: "\(next.name) \(next.time)")
            default:
                SmallPrayerView(payload: payload, next: next, isTomorrow: entry.nextIsTomorrow)
            }
        } else {
            switch family {
            case .accessoryRectangular, .accessoryCircular, .accessoryInline:
                Text(WidgetLabels.appName)
            default:
                EmptyWidgetView()
            }
        }
    }
}

struct SmallPrayerView: View {
    let payload: WidgetPayloadData
    let next: PrayerRow
    let isTomorrow: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(WidgetLabels.nextPrayer(locale: payload.locale, isTomorrow: isTomorrow))
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(Color("accentText"))
            Text(next.name)
                .font(.system(size: 21, weight: .bold))
                .foregroundStyle(Color("layl"))
                .minimumScaleFactor(0.7)
            Text(next.time)
                .font(.system(size: 15))
                .foregroundStyle(Color("accentText"))
            if let iqamahTime = next.iqamahTime {
                Text("\(WidgetLabels.iqamah(locale: payload.locale)) \(iqamahTime)")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Color("ink"))
            }

            Spacer(minLength: 6)
            Hairline()

            HStack {
                Text(payload.cityName)
                    .font(.system(size: 11))
                    .foregroundStyle(Color("ink"))
                Spacer(minLength: 4)
                Text(next.date, style: .relative)
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Color("layl"))
                    .multilineTextAlignment(.trailing)
            }
            .padding(.top, 4)
        }
        .lineLimit(1)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct MediumPrayerView: View {
    let payload: WidgetPayloadData
    let day: WidgetPayloadData.DayPayload
    let next: PrayerRow
    let isTomorrow: Bool

    var body: some View {
        HStack(spacing: 9) {
            VStack(alignment: .leading, spacing: 2) {
                Text(WidgetLabels.nextPrayer(locale: payload.locale, isTomorrow: isTomorrow))
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Color("accentText"))
                Text(next.name)
                    .font(.system(size: 20, weight: .bold))
                    .foregroundStyle(Color("layl"))
                Text(next.time)
                    .font(.system(size: 14))
                    .foregroundStyle(Color("accentText"))
                if let iqamahTime = next.iqamahTime {
                    Text("\(WidgetLabels.iqamah(locale: payload.locale)) \(iqamahTime)")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(Color("ink"))
                }
                Text(next.date, style: .relative)
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Color("ink"))
                    .padding(.top, 4)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .frame(width: 112, alignment: .leading)

            Rectangle().fill(Color("line")).frame(width: 1)

            VStack(spacing: 0) {
                ForEach(day.scheduleRows) { row in
                    ScheduleLine(row: row, isNext: !isTomorrow && row.prayerKey == next.key, size: 11)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

/// The app's Today screen on one card: the next prayer, then the whole day.
struct FullDayView: View {
    let payload: WidgetPayloadData
    let day: WidgetPayloadData.DayPayload
    let next: PrayerRow
    let isTomorrow: Bool

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(payload.cityName)
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(Color("layl"))
                Spacer(minLength: 8)
                Text(day.hijriDate ?? payload.hijriDate)
                    .font(.system(size: 12))
                    .foregroundStyle(Color("ink"))
            }
            .padding(.horizontal, 7)

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(WidgetLabels.nextPrayer(locale: payload.locale, isTomorrow: isTomorrow))
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(Color("raml"))
                    Text(next.name)
                        .font(.system(size: 22, weight: .bold))
                        .foregroundStyle(Color("nur"))
                }
                Spacer(minLength: 8)
                VStack(alignment: .trailing, spacing: 4) {
                    Text(next.time)
                        .font(.system(size: 17))
                        .foregroundStyle(Color("raml"))
                    Text(next.date, style: .relative)
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(Color("nur"))
                        .multilineTextAlignment(.trailing)
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background { NextFill(cornerRadius: 14) }
            .padding(.vertical, 10)

            ForEach(Array(day.scheduleRows.enumerated()), id: \.element.id) { index, row in
                if index > 0 { Hairline().padding(.horizontal, 7) }
                ScheduleLine(row: row, isNext: false, size: 14)
                    .frame(maxHeight: .infinity)
            }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

struct LockRectangularView: View {
    let next: PrayerRow

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 1) {
                Text(next.name)
                    .font(.headline)
                    .widgetAccentable()
                Text(next.time)
                Text(next.date, style: .relative)
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .lineLimit(1)
    }
}

struct LockCircularView: View {
    let next: PrayerRow

    /// "2:53 PM" without the half of the day, which does not fit the circle.
    private var clock: String {
        next.time.split(whereSeparator: \.isWhitespace).first.map(String.init) ?? next.time
    }

    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
                Text(next.name)
                    .font(.system(size: 11, weight: .semibold))
                    .widgetAccentable()
                Text(clock)
                    .font(.system(size: 16, weight: .bold))
            }
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(4)
        }
    }
}
