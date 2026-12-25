import { create } from "zustand";
import { persist } from "zustand/middleware";
import { quranPlacesSchema, rememberQuranPlace, type QuranPlace } from "@pray-times/core";

type QuranPlacesStore = {
  places: QuranPlace[];
  /** `finished` is the surah the reader has just gone on from. */
  remember: (place: QuranPlace, finished?: number) => void;
};

/** Where the reader stopped, kept on this device only. */
export const useQuranPlaces = create<QuranPlacesStore>()(
  persist(
    (set) => ({
      places: [],
      remember: (place, finished) =>
        set(({ places }) => ({ places: rememberQuranPlace(places, place, finished) })),
    }),
    {
      name: "pray-times:quran-places:v1",
      partialize: ({ places }) => ({ places }),
      merge: (saved, current) => {
        const places = quranPlacesSchema.safeParse((saved as Partial<QuranPlacesStore>)?.places);
        return places.success ? { ...current, places: places.data } : current;
      },
    }
  )
);
