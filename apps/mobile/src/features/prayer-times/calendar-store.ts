import {
  addDaysToLocalDate,
  addMonthsToYearMonth,
  compareLocalDates,
  daysInMonth,
  localDateFor,
  localYearMonth,
  parsePrayerDay,
  prayerMethodForCity,
  type City,
  type PrayerDay,
} from "@pray-times/core";

export type AsyncKeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export type FetchPrayerMonthLike = (
  city: City,
  options: { year: number; month: number }
) => Promise<PrayerDay[]>;

const MONTH_CACHE_PREFIX = "pray-times:prayer-month:v1:";
const MONTH_INDEX_KEY = "pray-times:prayer-month-index:v1";

/** Refresh a cached month after 7 days when online; offline still uses the verified cache. */
export const MONTH_REFRESH_INTERVAL_MS = 7 * 24 * 60 * 60_000;

type StoredMonthRecord = {
  version: 1;
  year: number;
  month: number;
  fetchedAtMs: number;
  days: PrayerDay[];
};

export function prayerMonthCacheKey(cityId: string, year: number, month: number): string {
  return `${MONTH_CACHE_PREFIX}${cityId}:${year}-${String(month).padStart(2, "0")}`;
}

function parseMonthFromKey(key: string): { year: number; month: number } | undefined {
  if (!key.startsWith(MONTH_CACHE_PREFIX)) return undefined;
  const match = /:(\d{4})-(\d{2})$/.exec(key);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return undefined;
  }
  return { year, month };
}

function isMonthOlderThan(
  candidate: { year: number; month: number },
  cutoff: { year: number; month: number }
): boolean {
  return (
    candidate.year < cutoff.year ||
    (candidate.year === cutoff.year && candidate.month < cutoff.month)
  );
}

function matchesCityAndMonth(day: PrayerDay, city: City, year: number, month: number): boolean {
  const ym = localYearMonth(day.requestedDate);
  return (
    ym.year === year &&
    ym.month === month &&
    day.city.id === city.id &&
    day.city.latitude === city.latitude &&
    day.city.longitude === city.longitude &&
    day.city.timeZone === city.timeZone &&
    day.method.id === prayerMethodForCity(city).id
  );
}

export async function readCachedPrayerMonth(
  storage: AsyncKeyValueStorage,
  city: City,
  year: number,
  month: number
): Promise<{ days: PrayerDay[]; fetchedAtMs: number } | undefined> {
  const expectedDays = daysInMonth(year, month);
  try {
    const raw = await storage.getItem(prayerMonthCacheKey(city.id, year, month));
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<StoredMonthRecord>;
    if (
      parsed.version !== 1 ||
      parsed.year !== year ||
      parsed.month !== month ||
      typeof parsed.fetchedAtMs !== "number" ||
      !Number.isFinite(parsed.fetchedAtMs) ||
      !Array.isArray(parsed.days) ||
      parsed.days.length !== expectedDays
    ) {
      return undefined;
    }
    const verified: PrayerDay[] = [];
    for (const candidate of parsed.days) {
      const day = parsePrayerDay(candidate);
      if (!day || !matchesCityAndMonth(day, city, year, month)) return undefined;
      verified.push(day);
    }
    return { days: verified, fetchedAtMs: parsed.fetchedAtMs };
  } catch {
    return undefined;
  }
}

async function readIndex(storage: AsyncKeyValueStorage): Promise<string[]> {
  try {
    const raw = await storage.getItem(MONTH_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.every((item) => typeof item === "string") ? parsed : [];
  } catch {
    return [];
  }
}

async function recordAndPruneMonthKey(
  storage: AsyncKeyValueStorage,
  key: string,
  now: Date,
  timeZone: string
): Promise<void> {
  try {
    const today = localDateFor(timeZone, now);
    const current = localYearMonth(today);
    const cutoff = addMonthsToYearMonth(current.year, current.month, -1);
    const existing = await readIndex(storage);
    const nextKeys = new Set<string>(existing);
    nextKeys.add(key);

    const removals: Promise<void>[] = [];
    for (const candidateKey of [...nextKeys]) {
      const ym = parseMonthFromKey(candidateKey);
      if (!ym || isMonthOlderThan(ym, cutoff)) {
        nextKeys.delete(candidateKey);
        removals.push(storage.removeItem(candidateKey).catch(() => undefined));
      }
    }
    await Promise.all(removals);
    await storage.setItem(MONTH_INDEX_KEY, JSON.stringify([...nextKeys]));
  } catch {
    // Pruning is best-effort; never fail a verified calendar write.
  }
}

export async function writeCachedPrayerMonth(
  storage: AsyncKeyValueStorage,
  city: City,
  year: number,
  month: number,
  days: PrayerDay[],
  now = new Date()
): Promise<void> {
  const key = prayerMonthCacheKey(city.id, year, month);
  const record: StoredMonthRecord = {
    version: 1,
    year,
    month,
    fetchedAtMs: now.getTime(),
    days,
  };
  try {
    await storage.setItem(key, JSON.stringify(record));
    await recordAndPruneMonthKey(storage, key, now, city.timeZone);
  } catch {
    // Storage failures must not prevent verified prayer times from being used.
  }
}

const inFlightMonths = new Map<string, Promise<PrayerDay[]>>();

function inFlightKey(city: City, year: number, month: number): string {
  return [
    city.id,
    city.latitude,
    city.longitude,
    city.timeZone,
    prayerMethodForCity(city).id,
    year,
    month,
  ].join(":");
}

export async function loadPrayerMonthWithDeps(
  city: City,
  year: number,
  month: number,
  deps: {
    storage: AsyncKeyValueStorage;
    fetchMonth: FetchPrayerMonthLike;
    now?: Date;
    forceRefresh?: boolean;
  }
): Promise<PrayerDay[]> {
  const now = deps.now ?? new Date();
  const cached = await readCachedPrayerMonth(deps.storage, city, year, month);
  const isFresh =
    cached !== undefined && now.getTime() - cached.fetchedAtMs < MONTH_REFRESH_INTERVAL_MS;
  if (cached && isFresh && !deps.forceRefresh) {
    return cached.days;
  }

  const dedupeKey = inFlightKey(city, year, month);
  const existingRequest = inFlightMonths.get(dedupeKey);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    try {
      const fresh = await deps.fetchMonth(city, { year, month });
      await writeCachedPrayerMonth(deps.storage, city, year, month, fresh, now);
      return fresh;
    } catch (error) {
      if (cached) return cached.days;
      throw error;
    } finally {
      inFlightMonths.delete(dedupeKey);
    }
  })();

  inFlightMonths.set(dedupeKey, request);
  return request;
}

/**
 * Merges one or more verified monthly arrays into a deduplicated, chronological
 * list starting from `todayDate` (DD-MM-YYYY) onward.
 */
export function extractUpcomingDays(
  months: readonly (readonly PrayerDay[] | undefined)[],
  todayDate: string
): PrayerDay[] {
  const byDate = new Map<string, PrayerDay>();
  for (const monthDays of months) {
    if (!monthDays) continue;
    for (const day of monthDays) {
      if (compareLocalDates(day.requestedDate, todayDate) >= 0) {
        byDate.set(day.requestedDate, day);
      }
    }
  }
  return [...byDate.values()].sort((left, right) =>
    compareLocalDates(left.requestedDate, right.requestedDate)
  );
}

export type UpcomingPrayerDaysResult = {
  todayDate: string;
  tomorrowDate: string;
  today?: PrayerDay;
  tomorrow?: PrayerDay;
  days: PrayerDay[];
  errors: unknown[];
};

export async function ensureUpcomingPrayerDaysWithDeps(
  city: City,
  deps: {
    storage: AsyncKeyValueStorage;
    fetchMonth: FetchPrayerMonthLike;
    now?: Date;
    forceRefresh?: boolean;
  }
): Promise<UpcomingPrayerDaysResult> {
  const now = deps.now ?? new Date();
  const todayDate = localDateFor(city.timeZone, now);
  const tomorrowDate = addDaysToLocalDate(todayDate, 1);
  const current = localYearMonth(todayDate);
  const next = addMonthsToYearMonth(current.year, current.month, 1);

  const results = await Promise.allSettled([
    loadPrayerMonthWithDeps(city, current.year, current.month, deps),
    loadPrayerMonthWithDeps(city, next.year, next.month, deps),
  ]);

  const months: PrayerDay[][] = [];
  const errors: unknown[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") months.push(result.value);
    else errors.push(result.reason);
  }

  const days = extractUpcomingDays(months, todayDate);
  const today = days.find((day) => day.requestedDate === todayDate);
  const tomorrow = days.find((day) => day.requestedDate === tomorrowDate);

  return { todayDate, tomorrowDate, today, tomorrow, days, errors };
}
