import Storage from "expo-sqlite/kv-store";
import { withOrderedWrites } from "@/lib/ordered-storage";

/** Shared async key-value storage for settings, query persistence, and notification ids. */
export const appStorage = withOrderedWrites(Storage);
