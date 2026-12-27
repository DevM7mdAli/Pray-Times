import Foundation

/// Mirrors apps/mobile/src/widgets/labels.ts, which itself is copied from
/// apps/mobile/src/lib/i18n.ts — kept in sync by hand since this target can't
/// import the app's i18next runtime.
enum WidgetLabels {
    static func nextPrayer(locale: String, isTomorrow: Bool) -> String {
        if locale == "ar" {
            return isTomorrow ? "الصلاة القادمة غدًا" : "الصلاة القادمة"
        }
        return isTomorrow ? "Next prayer tomorrow" : "Next prayer"
    }

    static func iqamah(locale: String) -> String {
        locale == "ar" ? "الإقامة" : "Iqamah"
    }

    /// The widget gallery, and a widget without times yet, know only the phone's language.
    private static var phoneIsArabic: Bool {
        Locale.preferredLanguages.first?.hasPrefix("ar") ?? false
    }

    static var appName: String { phoneIsArabic ? "أوقات الصلاة" : "Pray Times" }
    static var openApp: String { phoneIsArabic ? "افتح التطبيق لعرض المواقيت" : "Open the app to load the times" }
    static var galleryNextPrayer: String { phoneIsArabic ? "الصلاة القادمة" : "Next Prayer" }
    static var galleryTodayTimes: String { phoneIsArabic ? "مواقيت اليوم" : "Today’s Times" }
    static var galleryHijriDate: String { phoneIsArabic ? "التاريخ الهجري" : "Hijri Date" }
}
