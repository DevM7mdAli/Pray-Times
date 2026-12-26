import { Trans, useTranslation } from "react-i18next";
import { RECITATION_SOURCE_URL } from "@pray-times/core";
import { Text, View } from "@/components/primitives";
import { SourceLink } from "@/components/source-link";
import { textVersion, translationVersion } from "@/features/quran/surahs";
import { usePreferencesStore } from "@/store/preferences-store";

/** The text and translation must be named and linked, and QuranEnc.com have its version given. */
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
      <Text align="auto" className="text-13 text-muted">
        <Trans
          components={{ site: <SourceLink url={RECITATION_SOURCE_URL} /> }}
          i18nKey="quranRecitationSource"
          t={t}
        />
      </Text>
    </View>
  );
}
