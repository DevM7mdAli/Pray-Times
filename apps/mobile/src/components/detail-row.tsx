import { Text, View } from "@/components/primitives";

/** A line of a card's list: what it is, and when. */
export function DetailRow({
  label,
  note,
  values,
}: {
  label: string;
  note?: string;
  values: string[];
}) {
  return (
    <View
      accessible
      className="border-nur/10 flex-row items-center justify-between gap-4 border-t py-4"
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-nur font-bold">{label}</Text>
        {note ? <Text className="text-11 text-muted">{note}</Text> : null}
      </View>
      <View className="items-end">
        {values.map((value) => (
          <Text className="text-muted" key={value}>
            {value}
          </Text>
        ))}
      </View>
    </View>
  );
}
