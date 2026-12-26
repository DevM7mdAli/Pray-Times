import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_RECITER, reciterById } from "@pray-times/core";

type ReciterStore = {
  reciterId: string;
  chooseReciter: (id: string) => void;
  /** The duas have reciters of their own, known by name. Not every dua has every one. */
  duaReciter: string | undefined;
  chooseDuaReciter: (name: string) => void;
};

/** The reciters to listen to, kept on this device only. */
export const useReciterStore = create<ReciterStore>()(
  persist(
    (set) => ({
      reciterId: DEFAULT_RECITER.id,
      chooseReciter: (id) => set({ reciterId: reciterById(id).id }),
      duaReciter: undefined,
      chooseDuaReciter: (name) => set({ duaReciter: name }),
    }),
    {
      name: "pray-times:reciter:v1",
      partialize: ({ reciterId, duaReciter }) => ({ reciterId, duaReciter }),
      merge: (saved, current) => {
        const { reciterId, duaReciter } = (saved ?? {}) as Partial<ReciterStore>;
        return {
          ...current,
          reciterId: reciterById(reciterId).id,
          duaReciter: typeof duaReciter === "string" ? duaReciter : undefined,
        };
      },
    }
  )
);
