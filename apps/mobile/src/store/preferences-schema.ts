import { z } from "zod";
import {
  RAMADAN_START_SHIFTS,
  SUPPORTED_LOCALES,
  citySchema,
  iqamahSettingsByCitySchema,
  isPrayerMethodId,
  type PrayerMethodId,
  type RamadanStart,
} from "@pray-times/core";

const enabledPrayersSchema = z.object({
  Fajr: z.boolean(),
  Dhuhr: z.boolean(),
  Asr: z.boolean(),
  Maghrib: z.boolean(),
  Isha: z.boolean(),
});

const ramadanStartSchema = z.object({
  hijriYear: z.string().min(1),
  shift: z.literal(RAMADAN_START_SHIFTS),
}) satisfies z.ZodType<RamadanStart>;

export const preferencesDataSchema = z.object({
  locale: z.enum(SUPPORTED_LOCALES),
  cityId: z.string().min(1),
  savedCities: z.array(citySchema),
  methodOverrides: z.record(
    z.string().min(1),
    z
      .number()
      .int()
      .refine((value): value is PrayerMethodId => isPrayerMethodId(value))
  ),
  iqamahByCity: iqamahSettingsByCitySchema.default({}),
  enabledPrayers: enabledPrayersSchema,
  notificationsEnabled: z.boolean(),
  // Dropped rather than thrown when unreadable: it must never cost the reader
  // their city and alerts.
  ramadanStart: ramadanStartSchema.optional().catch(undefined),
});

export type PreferencesData = z.infer<typeof preferencesDataSchema>;

export const preferencesEnvelopeSchema = z.object({
  state: preferencesDataSchema,
  version: z.number().int(),
});
