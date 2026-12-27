import SwiftUI
import WidgetKit

/// The day's prayers alone, in the small size.
struct TodayTimesEntryView: View {
    let entry: PrayerEntry

    var body: some View {
        if let payload = entry.payload {
            let day = entry.displayDay ?? payload.today
            VStack(alignment: .leading, spacing: 0) {
                Text(payload.cityName)
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Color("accentText"))
                    .lineLimit(1)
                    .padding(.horizontal, 7)
                    .padding(.bottom, 3)
                ForEach(day.prayers, id: \.key) { prayer in
                    ScheduleLine(
                        row: ScheduleRow(
                            id: prayer.key,
                            kind: "prayer",
                            prayerKey: prayer.key,
                            name: prayer.name,
                            time: prayer.time,
                            iqamahTime: nil
                        ),
                        isNext: !entry.nextIsTomorrow && prayer.key == entry.nextPrayer?.key,
                        size: 13
                    )
                    .frame(maxHeight: .infinity)
                }
            }
            .padding(-5)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            EmptyWidgetView()
        }
    }
}

/// Today's Hijri date, with the next prayer beneath it.
struct HijriDateEntryView: View {
    let entry: PrayerEntry

    var body: some View {
        if let payload = entry.payload {
            let day = entry.displayDay ?? payload.today
            VStack(alignment: .leading, spacing: 0) {
                if let hijri = day.hijri {
                    Text(hijri.day)
                        .font(.system(size: 38, weight: .bold))
                        .foregroundStyle(Color("layl"))
                    Text(hijri.month)
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color("accentText"))
                    Text(hijri.year)
                        .font(.system(size: 12))
                        .foregroundStyle(Color("ink"))
                } else {
                    Text(day.hijriDate ?? payload.hijriDate)
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(Color("layl"))
                        .lineLimit(2)
                }
                Spacer(minLength: 6)
                if let next = entry.nextPrayer {
                    Hairline()
                    HStack {
                        Text(next.name)
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Color("layl"))
                        Spacer(minLength: 4)
                        Text(next.time)
                            .font(.system(size: 12))
                            .foregroundStyle(Color("ink"))
                    }
                    .padding(.top, 6)
                }
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            EmptyWidgetView()
        }
    }
}
