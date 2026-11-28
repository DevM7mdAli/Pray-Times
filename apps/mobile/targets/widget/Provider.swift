import WidgetKit
import Foundation

struct PrayerEntry: TimelineEntry {
    let date: Date
    let payload: WidgetPayloadData?
    let displayDay: WidgetPayloadData.DayPayload?
    let nextPrayer: PrayerRow?
    let nextIsTomorrow: Bool
}

struct Provider: TimelineProvider {
    /// Must match `ios.entitlements["com.apple.security.application-groups"]`
    /// in app.json and `IOS_APP_GROUP` in apps/mobile/src/widgets/sync.ts.
    static let appGroup = "group.com.devm7mdali.praytimes"
    static let payloadKey = "payload"

    /// Build ~48 hours of WidgetKit entries per refresh so tomorrow's transitions
    /// are already queued even if iOS defers the next timeline reload.
    private static let timelineWindowMs: Double = 48 * 60 * 60 * 1000
    private static let maxTimelineEntries = 24

    func placeholder(in context: Context) -> PrayerEntry {
        PrayerEntry(date: .now, payload: nil, displayDay: nil, nextPrayer: nil, nextIsTomorrow: false)
    }

    func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) {
        completion(buildTimeline(from: .now).entries.first ?? placeholder(in: context))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
        let built = buildTimeline(from: .now)
        completion(Timeline(entries: built.entries, policy: .after(built.refreshAt)))
    }

    private func loadPayload() -> WidgetPayloadData? {
        guard let defaults = UserDefaults(suiteName: Self.appGroup),
              let json = defaults.string(forKey: Self.payloadKey),
              let data = json.data(using: .utf8)
        else { return nil }
        return try? JSONDecoder().decode(WidgetPayloadData.self, from: data)
    }

    private func resolveState(
        payload: WidgetPayloadData,
        atMs nowMs: Double
    ) -> (displayDay: WidgetPayloadData.DayPayload, nextPrayer: PrayerRow?, nextIsTomorrow: Bool) {
        let days = payload.allDays

        let activeDay: WidgetPayloadData.DayPayload
        if let matched = days.first(where: { day in
            guard let start = day.dayStartMs, let end = day.dayEndMs else { return false }
            return start <= nowMs && nowMs < end
        }) {
            activeDay = matched
        } else if let first = days.first, let firstStart = first.dayStartMs, nowMs < firstStart {
            activeDay = first
        } else if let upcomingDay = days.first(where: { day in
            day.prayers.contains { $0.timestampMs > nowMs }
        }) {
            activeDay = upcomingDay
        } else {
            activeDay = days.last ?? payload.today
        }

        for day in days {
            if let nextRow = day.prayers.first(where: { $0.timestampMs > nowMs }) {
                return (
                    displayDay: activeDay,
                    nextPrayer: nextRow,
                    nextIsTomorrow: day.date != activeDay.date
                )
            }
        }

        return (displayDay: activeDay, nextPrayer: nil, nextIsTomorrow: false)
    }

    /// Generates entries at every prayer transition and local midnight inside
    /// the next 48 hours from the preloaded multi-day calendar, so the widget
    /// rolls over daily on its own without the app ever needing to be opened.
    private func buildTimeline(from referenceDate: Date) -> (entries: [PrayerEntry], refreshAt: Date) {
        guard let payload = loadPayload() else {
            let empty = PrayerEntry(
                date: referenceDate,
                payload: nil,
                displayDay: nil,
                nextPrayer: nil,
                nextIsTomorrow: false
            )
            return ([empty], referenceDate.addingTimeInterval(30 * 60))
        }

        let nowMs = referenceDate.timeIntervalSince1970 * 1000
        let initial = resolveState(payload: payload, atMs: nowMs)

        guard initial.nextPrayer != nil else {
            let expired = PrayerEntry(
                date: referenceDate,
                payload: payload,
                displayDay: initial.displayDay,
                nextPrayer: nil,
                nextIsTomorrow: false
            )
            return ([expired], referenceDate.addingTimeInterval(30 * 60))
        }

        let windowEndMs = nowMs + Self.timelineWindowMs
        var rawInstants: [Double] = [nowMs]
        var nextMidnightMs: Double?

        for day in payload.allDays {
            if let start = day.dayStartMs, start > nowMs {
                if nextMidnightMs == nil || start < nextMidnightMs! {
                    nextMidnightMs = start
                }
                if start <= windowEndMs {
                    rawInstants.append(start)
                }
            }
            for prayer in day.prayers where prayer.timestampMs > nowMs && prayer.timestampMs <= windowEndMs {
                rawInstants.append(prayer.timestampMs)
            }
        }

        rawInstants.sort()

        var instants: [Double] = []
        for instant in rawInstants {
            if let last = instants.last, instant - last < 1000 {
                continue
            }
            instants.append(instant)
            if instants.count >= Self.maxTimelineEntries {
                break
            }
        }

        var entries: [PrayerEntry] = []
        for instant in instants {
            let state = resolveState(payload: payload, atMs: instant)
            entries.append(
                PrayerEntry(
                    date: Date(timeIntervalSince1970: instant / 1000),
                    payload: payload,
                    displayDay: state.displayDay,
                    nextPrayer: state.nextPrayer,
                    nextIsTomorrow: state.nextIsTomorrow
                )
            )
            if state.nextPrayer == nil {
                break
            }
        }

        let lastEntryDate = entries.last?.date ?? referenceDate.addingTimeInterval(60 * 60)
        let minRefreshDate = referenceDate.addingTimeInterval(60)
        let refreshAt: Date
        if let nextMidnightMs {
            let midnightRefresh = Date(timeIntervalSince1970: nextMidnightMs / 1000).addingTimeInterval(60)
            refreshAt = max(minRefreshDate, min(midnightRefresh, lastEntryDate))
        } else {
            refreshAt = max(minRefreshDate, lastEntryDate)
        }

        return (entries, refreshAt)
    }
}
