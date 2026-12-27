import type { ReactNode } from "react";
import { Linking } from "react-native";
import { Text } from "@/components/primitives";

/** Credits where a text came from. */
export function SourceLink({ children, url }: { children?: ReactNode; url: string }) {
  return (
    <Text
      accessibilityRole="link"
      className="text-13 text-raml-deep underline"
      onPress={() => void Linking.openURL(url)}
    >
      {children}
    </Text>
  );
}
