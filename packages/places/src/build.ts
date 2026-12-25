/**
 * Regenerates places.json, the list a detected position is named from without
 * asking any service.
 *
 *   node --import tsx packages/places/src/build.ts <work directory>
 *
 * Positions and populations come from GeoNames (CC BY 4.0). Arabic names
 * come from Wikidata (CC0), which records GeoNames ids, because GeoNames' own are
 * often a governorate's, misspelt or missing; they only fill the gaps. English
 * names come from Wikidata for Arab countries, where GeoNames keeps scholarly
 * transliterations, and from GeoNames everywhere else. The downloads stay in the work
 * directory, so a second run only repeats the filtering.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { CITIES } from "@pray-times/core";
import { CORRECTIONS, EXCLUDED_PLACES } from "./corrections.js";

const output = fileURLToPath(new URL("../places.json", import.meta.url));

const GEONAMES_URL = "https://download.geonames.org/export/dump";
const NAMES_TABLE = "alternateNamesV2";
const WIKIDATA_URL = "https://query.wikidata.org/sparql";
const USER_AGENT = "place-names-build/1.0";
const BATCH_SIZE = 400;

/** Smaller towns are kept only where most readers of this app live. */
const MIN_POPULATION = 15_000;
const ARAB_COUNTRIES = new Set(
  "SA AE QA KW BH OM YE IQ SY LB JO PS EG SD LY TN DZ MA MR SO DJ KM".split(" ")
);

/** Districts, and places that are abandoned, historical or destroyed. */
const EXCLUDED_FEATURES = new Set(["PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH"]);

/** "Paris 15 Vaugirard", "Ward 1": the city itself is the better answer. */
const NUMBERED_DISTRICT = /\d/;

const ARABIC_NAME = /^[\u0621-\u063a\u0641-\u064a\s\-،.]+$/;

type Place = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  population: number;
  arabicNames: string[];
  englishNames: string[];
};

type Names = { ar?: string; en?: string; sitelinks: number };

async function exists(file: string): Promise<boolean> {
  return access(file).then(
    () => true,
    () => false
  );
}

async function readTable(work: string, name: string): Promise<string[][]> {
  const archive = path.join(work, `${name}.zip`);
  if (!(await exists(archive))) {
    const response = await fetch(`${GEONAMES_URL}/${name}.zip`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!response.ok) throw new Error(`GeoNames answered ${response.status}`);
    await writeFile(archive, Buffer.from(await response.arrayBuffer()));
  }
  // Streamed, because the names table is larger than a string can be.
  const unzip = spawn("unzip", ["-p", archive, `${name}.txt`], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = once(unzip, "close");
  const rows: string[][] = [];
  for await (const line of createInterface({ input: unzip.stdout })) {
    const fields = line.split("\t");
    if (name !== NAMES_TABLE || fields[2] === "ar" || fields[2] === "en") rows.push(fields);
  }
  const [status] = (await closed) as [number];
  if (status !== 0) throw new Error(`Could not unpack ${archive}`);
  return rows;
}

async function readGeoNames(work: string): Promise<Place[]> {
  const places = (await readTable(work, "cities1000")).flatMap((field): Place[] => {
    const [id, name, asciiName, , latitude, longitude, , feature, country] = field;
    const population = Number(field[14]);
    if (!id || !name || !asciiName || !feature || !country) return [];
    if (EXCLUDED_FEATURES.has(feature) || EXCLUDED_PLACES.has(id)) return [];
    const arab = ARAB_COUNTRIES.has(country);
    if (population < MIN_POPULATION && !arab) return [];
    if (!arab && NUMBERED_DISTRICT.test(name)) return [];
    return [
      {
        id,
        // Without the dots and bars of a scholarly transliteration.
        name: arab ? asciiName : name,
        latitude: Number(latitude),
        longitude: Number(longitude),
        country,
        population,
        arabicNames: [],
        englishNames: [],
      },
    ];
  });

  const byId = new Map(places.map((place) => [place.id, place]));
  for (const [, id, language, name, preferred, , colloquial, historic] of await readTable(
    work,
    NAMES_TABLE
  )) {
    if (!id || !name || colloquial === "1" || historic === "1") continue;
    const place = byId.get(id);
    const names = language === "ar" ? place?.arabicNames : place?.englishNames;
    if (preferred === "1") names?.unshift(name);
    else names?.push(name);
  }
  return places;
}

async function queryWikidata(ids: readonly string[]): Promise<Record<string, Names>> {
  const query = `SELECT ?id ?ar ?en ?sitelinks WHERE {
    VALUES ?id { ${ids.map((id) => `"${id}"`).join(" ")} }
    ?item wdt:P1566 ?id; wikibase:sitelinks ?sitelinks.
    OPTIONAL { ?item rdfs:label ?ar. FILTER(LANG(?ar) = "ar") }
    OPTIONAL { ?item rdfs:label ?en. FILTER(LANG(?en) = "en") }
  }`;
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(WIKIDATA_URL, {
      method: "POST",
      headers: { Accept: "application/sparql-results+json", "User-Agent": USER_AGENT },
      body: new URLSearchParams({ query }),
    });
    if (!response.ok) {
      if (attempt === 5) throw new Error(`Wikidata answered ${response.status}`);
      const wait = Number(response.headers.get("retry-after")) || attempt * 10;
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      continue;
    }
    const body = (await response.json()) as {
      results: { bindings: Record<string, { value: string } | undefined>[] };
    };
    const names: Record<string, Names> = {};
    for (const row of body.results.bindings) {
      const id = row.id?.value;
      if (!id) continue;
      const sitelinks = Number(row.sitelinks?.value ?? 0);
      // Two items can claim one id; the better known one is the place itself.
      if ((names[id]?.sitelinks ?? -1) >= sitelinks) continue;
      names[id] = { ar: row.ar?.value, en: row.en?.value, sitelinks };
    }
    return names;
  }
}

async function readNames(work: string, places: readonly Place[]): Promise<Record<string, Names>> {
  const cache = path.join(work, "wikidata.json");
  const names: Record<string, Names | null> = (await exists(cache))
    ? (JSON.parse(await readFile(cache, "utf8")) as Record<string, Names | null>)
    : {};
  const missing = places.map((place) => place.id).filter((id) => !(id in names));
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const batch = missing.slice(start, start + BATCH_SIZE);
    const found = await queryWikidata(batch);
    for (const id of batch) names[id] = found[id] ?? null;
    await writeFile(cache, JSON.stringify(names));
    console.log(`Named ${Math.min(start + BATCH_SIZE, missing.length)} of ${missing.length}`);
  }
  return Object.fromEntries(
    Object.entries(names).filter((entry): entry is [string, Names] => entry[1] !== null)
  );
}

/** "Yanbu governorate" is an item about the city as often as about the region. */
const ARABIC_REGION = /^(محافظة|ولاية|إمارة|بلدية|ناحية|قضاء|مديرية|دائرة|مركز)\s+/;
const ENGLISH_REGION = /\s+(governorate|district|municipality|subdistrict)$/i;
const DISAMBIGUATION = /\s*[(（,،].*$/;
/** Macrons, dots and cedillas of transliteration, but not French accents. */
const TRANSLITERATION_MARKS = /[\u0304\u0323\u0327\u0331]/g;

/** Drops vowel marks and qualifiers, then refuses anything that is not Arabic. */
function cleanArabic(value: string | undefined): string | undefined {
  const name = value
    ?.normalize("NFKC")
    .replaceAll("\u0671", "ا")
    .replace(/[\p{Mn}\p{Cf}\u0640]/gu, "")
    .replace(DISAMBIGUATION, "")
    .replace(ARABIC_REGION, "")
    .replace(/\s+/g, " ")
    .trim();
  return name && ARABIC_NAME.test(name) ? name : undefined;
}

function cleanEnglish(value: string | undefined): string | undefined {
  const name = value
    ?.replace(DISAMBIGUATION, "")
    .replace(ENGLISH_REGION, "")
    .replaceAll("|", " ")
    .trim();
  return name || undefined;
}

function englishName(place: Place, wikidata: string | undefined): string {
  if (!ARAB_COUNTRIES.has(place.country)) {
    return cleanEnglish(place.englishNames[0]) ?? place.name;
  }
  const name = cleanEnglish(wikidata) ?? place.name;
  return name.normalize("NFD").replace(TRANSLITERATION_MARKS, "").normalize("NFC");
}

async function main(): Promise<void> {
  const work = process.argv[2];
  if (!work) throw new Error("Pass a directory to keep the downloads in");
  await mkdir(work, { recursive: true });

  const found = await readGeoNames(work);
  const names = await readNames(work, found);

  const places = found
    .flatMap((place) => {
      const correction = CORRECTIONS[place.id];
      const ar =
        correction?.ar ??
        [names[place.id]?.ar, ...place.arabicNames].map(cleanArabic).find((name) => name);
      const en = correction?.en ?? englishName(place, names[place.id]?.en);
      // A small town nobody can be shown in Arabic only hides its neighbour.
      if (!ar && place.population < MIN_POPULATION) return [];
      return [{ ...place, ar, en }];
    })
    .sort(
      (left, right) => right.population - left.population || Number(left.id) - Number(right.id)
    );

  // The app already has its own spelling for the bundled cities.
  for (const city of CITIES) {
    const match = places.find(
      (place) =>
        place.ar === city.nameAr &&
        Math.abs(place.latitude - city.latitude) < 0.2 &&
        Math.abs(place.longitude - city.longitude) < 0.2
    );
    if (!match) throw new Error(`Nothing in the list is ${city.nameEn}`);
    match.en = city.nameEn;
  }

  const rows = places.map((place) =>
    [
      place.latitude.toFixed(2),
      place.longitude.toFixed(2),
      Math.round(place.population / 1000),
      place.en,
      place.ar ?? "",
    ].join("|")
  );

  await writeFile(
    output,
    `${JSON.stringify(
      {
        source: "GeoNames (CC BY 4.0) and Wikidata (CC0), built by packages/places/src/build.ts",
        columns: "latitude|longitude|thousands of people|English name|Arabic name",
        places: rows.join("\n"),
      },
      null,
      2
    )}\n`
  );
  const arabic = rows.filter((row) => !row.endsWith("|")).length;
  console.log(`Wrote ${rows.length} places, ${arabic} with an Arabic name`);
  const unnamed = places.filter((place) => !place.ar && ARAB_COUNTRIES.has(place.country));
  for (const place of unnamed) {
    console.log(`No Arabic name: ${place.id} ${place.country} ${place.en} ${place.population}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
