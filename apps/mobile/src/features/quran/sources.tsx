import type { ReactNode } from "react";
import { Linking } from "react-native";
import { Trans, useTranslation } from "react-i18next";
import { Text, View } from "@/components/primitives";
import { textVersion, translationVersion } from "@/features/quran/surahs";
import { usePreferencesStore } from "@/store/preferences-store";

function SourceLink({ children, url }: { children?: ReactNode; url: string }) {
  return (
    <Text
      accessibilityRole="link"
      className="text-13 text-raml underline"
      onPress={() => void Linking.openURL(url)}
    >
      {children}
    </Text>
  );
}

/** Both sources require to be named and linked, and QuranEnc.com to have its version given. */
export function Sources() {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  return (
    <View className="mx-5 mt-8 gap-2">
      <Text align="auto" className="text-13 text-muted">
        <Trans
          components={{ site: <SourceLink url="https://tanzil.net" /> }}
          i18nKey="quranTextSource"
          t={t}
          values={{ version: textVersion }}
        />
      </Text>
      {locale === "en" ? (
        <Text align="auto" className="text-13 text-muted">
          <Trans
            components={{
              site: <SourceLink url="https://quranenc.com/en/browse/english_rwwad" />,
            }}
            i18nKey="quranTranslationSource"
            t={t}
            values={{ version: translationVersion }}
          />
        </Text>
      ) : null}
    </View>
  );
}
