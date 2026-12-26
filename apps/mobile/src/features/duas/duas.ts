import { queryOptions } from "@tanstack/react-query";
import { followsIthnaAshariMethod, type DuaGroup } from "@pray-times/core";
import duaList from "@pray-times/duas/dua-list.json";
import { loadDua } from "@pray-times/duas/texts";
import { selectedCityForPreferences, usePreferencesStore } from "@/store/preferences-store";

export const duaGroups = duaList as DuaGroup[];
export const allDuas = duaGroups.flatMap((group) => group.duas);

/** Whether the duas stand in place of Hisn al-Muslim, which the calculation method decides. */
export function useReadsDuas(): boolean {
  return usePreferencesStore((state) =>
    followsIthnaAshariMethod(selectedCityForPreferences(state))
  );
}

/** The text ships inside the app, so it opens without a connection. */
export function duaQuery(id: string) {
  return queryOptions({
    queryKey: ["dua", id],
    queryFn: async () => {
      const load = loadDua[id];
      if (!load) throw new Error(`There is no dua ${id}`);
      return (await load()).default;
    },
    networkMode: "always",
    staleTime: Infinity,
  });
}
