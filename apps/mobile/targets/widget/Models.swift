import Foundation

/// Mirrors `apps/mobile/src/widgets/payload.ts`'s `WidgetPrayerEntry`. Every
/// value here is already locale-formatted by the JS side — this target never
/// does timezone or locale math, only timestamp comparisons.
struct PrayerRow: Codable, Hashable {
    let key: String
    let name: String
    let time: String
    let timestampMs: Double
    let iqamahTime: String?
}

struct ScheduleRow: Codable, Hashable, Identifiable {
    let id: String
    let kind: String
    let prayerKey: String?
    let name: String
    let time: String
    let iqamahTime: String?
}

struct HijriParts: Codable {
    let day: String
    let month: String
    let year: String
}

/// Mirrors `WidgetPayload` from `apps/mobile/src/widgets/payload.ts`.
struct WidgetPayloadData: Codable {
    struct DayPayload: Codable {
        let date: String
        let dayStartMs: Double?
        let dayEndMs: Double?
        let hijriDate: String?
        /// Absent from payloads written by earlier app versions.
        let hijri: HijriParts?
        let prayers: [PrayerRow]
        let timeline: [ScheduleRow]?

        var scheduleRows: [ScheduleRow] {
            timeline ?? prayers.map {
                ScheduleRow(
                    id: $0.key,
                    kind: "prayer",
                    prayerKey: $0.key,
                    name: $0.name,
                    time: $0.time,
                    iqamahTime: $0.iqamahTime
                )
            }
        }
    }

    let version: Int?
    let locale: String
    let isRtl: Bool
    let cityName: String
    let timeZone: String?
    let hijriDate: String
    let updatedAt: Double
    let today: DayPayload
    let tomorrow: DayPayload
    let days: [DayPayload]?

    /// Chronological days in the payload, falling back to `[today, tomorrow]`
    /// for payloads written by earlier app versions.
    var allDays: [DayPayload] {
        if let days, !days.isEmpty {
            return days
        }
        return today.date == tomorrow.date ? [today] : [today, tomorrow]
    }
}
