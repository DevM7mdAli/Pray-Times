import { Trans, useTranslation } from "react-i18next";
import { useLocale } from "../../../i18n/useLocale";

function SourceLink({ href, children }: { href: string; children?: React.ReactNode }) {
  return (
    <a className="underline underline-offset-4 hover:text-nur" href={href}>
      {children}
    </a>
  );
}

/** Both sources require to be named and linked, and QuranEnc.com to have its version given. */
export function Sources({
  textVersion,
  translationVersion,
}: {
  textVersion: string;
  translationVersion: string;
}) {
  const { t } = useTranslation("quran");
  const locale = useLocale();
  return (
    <div className="mx-auto mt-10 grid max-w-3xl gap-1 text-13 text-muted">
      <p className="m-0">
        <Trans
          t={t}
          i18nKey="textSource"
          values={{ version: textVersion }}
          components={{ site: <SourceLink href="https://tanzil.net" /> }}
        />
      </p>
      {locale === "en" ? (
        <p className="m-0">
          <Trans
            t={t}
            i18nKey="translationSource"
            values={{ version: translationVersion }}
            components={{
              site: <SourceLink href="https://quranenc.com/en/browse/english_rwwad" />,
            }}
          />
        </p>
      ) : null}
    </div>
  );
}
