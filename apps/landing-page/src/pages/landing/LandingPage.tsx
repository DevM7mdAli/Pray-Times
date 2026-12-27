import { useTranslation } from "react-i18next";
import { SiteFooter } from "../../components/SiteFooter";
import { useDocumentLocale } from "../../i18n/useLocale";
import { SiteHeader } from "../../components/SiteHeader";
import { EverywhereSection } from "./sections/EverywhereSection";
import { FeaturesSection } from "./sections/FeaturesSection";
import { HeroSection } from "./sections/HeroSection";
import { MethodSection } from "./sections/MethodSection";
import { PrivacySection } from "./sections/PrivacySection";
import { WidgetSection } from "./sections/WidgetSection";

export function LandingPage() {
  const { t } = useTranslation("landing");
  useDocumentLocale({ title: t("documentTitle"), description: t("documentDescription") });

  return (
    <div className="overflow-x-clip bg-nur antialiased">
      <SiteHeader />
      <main id="top">
        <HeroSection />
        <FeaturesSection />
        <EverywhereSection />
        <WidgetSection />
        <MethodSection />
        <PrivacySection />
      </main>
      <SiteFooter />
    </div>
  );
}
