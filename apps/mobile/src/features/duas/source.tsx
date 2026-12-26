import { Trans, useTranslation } from "react-i18next";
import { Text } from "@/components/primitives";
import { SourceLink } from "@/components/source-link";

export function DuaSource() {
  const { t } = useTranslation();
  return (
    <Text align="auto" className="text-13 text-muted mx-5 mt-8">
      <Trans
        components={{ site: <SourceLink url="https://duas.pro" /> }}
        i18nKey="duasSource"
        t={t}
      />
    </Text>
  );
}
