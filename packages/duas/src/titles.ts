import type { DuaGroup } from "@pray-times/core";

/**
 * The names and the order of the contents. duas.pro's own Arabic titles are
 * partly misspelt, vowelled or missing, so the names here are the usual ones.
 */
export type Title = readonly [slug: string, ar: string, en: string, id?: string];

/** Days 19, 21 and 23 are not on duas.pro. */
const RAMADAN_DAYS = Array.from({ length: 30 }, (_, index) => index + 1).filter(
  (day) => ![19, 21, 23].includes(day)
);

/** By their number in the book. Numbers 37 and 45 are not on duas.pro. */
const SAHIFA: readonly (readonly [number: number, slug: string, ar: string, en: string])[] = [
  [1, "1-in-praise-of-god", "التحميد لله عز وجل", "In praise of God"],
  [
    2,
    "2-blessings-upon-gods-messenger",
    "الصلاة على محمد وآله",
    "Blessings upon Muhammad and his family",
  ],
  [
    3,
    "blessings-on-bearers-of-throne-and-angels",
    "الصلاة على حملة العرش",
    "Blessings upon the bearers of the Throne",
  ],
  [
    4,
    "blessings-on-followers-and-attestors-to-prophets",
    "الصلاة على أتباع الرسل ومصدقيهم",
    "Blessings upon the followers of the messengers",
  ],
  [
    5,
    "prayer-for-people-under-guardianship",
    "دعاؤه لنفسه وأهل ولايته",
    "For himself and those under his guardianship",
  ],
  [
    6,
    "6-his-supplication-for-morning-and-evening",
    "دعاؤه عند الصباح والمساء",
    "In the morning and evening",
  ],
  [7, "7-when-faced-with-worrisome-task", "دعاؤه في المهمات", "When faced with a worrisome task"],
  [
    8,
    "8-seeking-refuge-from-hateful-things",
    "دعاؤه في الاستعاذة",
    "Seeking refuge from hateful things",
  ],
  [
    9,
    "9-in-yearning-to-ask-forgiveness",
    "دعاؤه في الاشتياق إلى طلب المغفرة",
    "In yearning to ask forgiveness",
  ],
  [10, "10-seeking-asylum-with-god", "دعاؤه في اللجأ إلى الله تعالى", "In seeking asylum with God"],
  [11, "11-seeking-asylum-with-god", "دعاؤه بخواتم الخير", "For good outcomes"],
  [
    12,
    "12-his-supplication-in-confession-and-in-seeking-repentance-toward-god",
    "دعاؤه في الاعتراف وطلب التوبة",
    "In confession and seeking repentance",
  ],
  [13, "13-in-seeking-needs", "دعاؤه في طلب الحوائج", "In seeking needs"],
  [
    14,
    "14-when-hostility-was-shown-to-him",
    "دعاؤه في الظلامات",
    "When hostility was shown to him",
  ],
  [15, "15-his-supplication-when-sick", "دعاؤه عند المرض", "When sick"],
  [
    16,
    "16-in-asking-release-from-sins-and-seeking-pardon",
    "دعاؤه في الاستقالة من الذنوب",
    "In asking release from sins",
  ],
  [
    17,
    "17-when-he-mentioned-satan-sought-refuge-from-him",
    "دعاؤه في الاستعاذة من الشيطان",
    "Seeking refuge from Satan",
  ],
  [
    18,
    "18-when-perils-were-repelled-or-requests-quickly-granted",
    "دعاؤه في المحذورات",
    "When perils were repelled or requests granted",
  ],
  [
    19,
    "19-his-supplication-in-asking-for-water-during-a-drought",
    "دعاؤه في الاستسقاء",
    "Asking for rain in a drought",
  ],
  [
    20,
    "20-makaerumul-akhlaq-noble-traits",
    "دعاؤه في مكارم الأخلاق",
    "For noble traits (Makarim al-Akhlaq)",
  ],
  [
    21,
    "21-when-something-made-him-sorrowful",
    "دعاؤه إذا حزنه أمر",
    "When something made him sorrowful",
  ],
  [
    22,
    "22-his-supplication-in-hardship-effor-and-diffult-affairs",
    "دعاؤه عند الشدة",
    "In hardship and difficult affairs",
  ],
  [23, "23-when-he-asked-god-for-well-being", "دعاؤه بالعافية", "For well-being"],
  [24, "24-his-prayer-for-parents", "دعاؤه لأبويه", "For his parents"],
  [25, "25-his-supplication-for-his-children", "دعاؤه لولده", "For his children"],
  [
    26,
    "26-his-supplication-for-neighbours-and-friends",
    "دعاؤه لجيرانه وأوليائه",
    "For his neighbours and friends",
  ],
  [
    27,
    "27-his-supplication-for-people-of-frontiers",
    "دعاؤه لأهل الثغور",
    "For the people of the frontiers",
  ],
  [
    28,
    "28-his-supplication-in-fleeing-to-god-for-protection",
    "دعاؤه في التفزع إلى الله",
    "In fleeing to God",
  ],
  [
    29,
    "29-his-supplication-when-his-provision-was-stinted",
    "دعاؤه إذا قتر عليه الرزق",
    "When his provision was stinted",
  ],
  [
    30,
    "30-his-supplication-for-help-in-repaying-debts",
    "دعاؤه في المعونة على قضاء الدين",
    "For help in repaying debts",
  ],
  [31, "31-in-mentioning-and-asking-for-repentance", "دعاؤه بالتوبة", "For repentance"],
  [32, "32-his-supplication-in-the-night-prayer", "دعاؤه في صلاة الليل", "In the night prayer"],
  [
    33,
    "33-his-supplication-in-asking-for-the-best",
    "دعاؤه في الاستخارة",
    "In asking for the best (Istikhara)",
  ],
  [
    34,
    "34-when-he-was-afflicted-or-saw-someone-afflicted-with-the-disgrace-of-sin",
    "دعاؤه إذا ابتلي أو رأى مبتلى بفضيحة بذنب",
    "On seeing someone disgraced by a sin",
  ],
  [
    35,
    "35-in-satisfaction-when-he-looked-upon-the-companions-of-this-world",
    "دعاؤه في الرضا بالقضاء",
    "In contentment with God’s decree",
  ],
  [
    36,
    "36-when-he-saw-clouds-and-lightening-and-heard-the-thunder",
    "دعاؤه عند سماع الرعد",
    "On seeing lightning and hearing thunder",
  ],
  [38, "38-his-supplication-in-asking-pardon", "دعاؤه في الاعتذار", "In asking pardon"],
  [
    39,
    "39-his-supplication-in-seeking-pardon-and-mercy",
    "دعاؤه في طلب العفو والرحمة",
    "In seeking pardon and mercy",
  ],
  [40, "40-when-he-remembered-death", "دعاؤه عند ذكر الموت", "On remembering death"],
  [
    41,
    "41-his-supplication-in-asking-for-covering-and-protection",
    "دعاؤه في طلب الستر والوقاية",
    "For covering and protection",
  ],
  [
    42,
    "42-upon-completing-a-reading-of-the-quran",
    "دعاؤه عند ختم القرآن",
    "On completing the Qur’an",
  ],
  [
    43,
    "43-when-he-looked-at-the-new-crescent-moon",
    "دعاؤه إذا نظر إلى الهلال",
    "On seeing the new crescent",
  ],
  [
    44,
    "44-for-the-coming-of-the-month-of-ramadan",
    "دعاؤه لدخول شهر رمضان",
    "For the coming of Ramadan",
  ],
  [
    46,
    "46-on-the-day-of-fast-breaking-and-on-friday",
    "دعاؤه في عيد الفطر والجمعة",
    "On Eid al-Fitr and Fridays",
  ],
  [47, "47-his-supplication-on-the-day-of-arafah", "دعاؤه في يوم عرفة", "On the day of Arafah"],
  [
    48,
    "48-his-supplication-on-the-day-of-sacrifice-and-friday",
    "دعاؤه في يوم الأضحى والجمعة",
    "On Eid al-Adha and Fridays",
  ],
  [
    49,
    "49-repelling-the-trickery-of-enemiees",
    "دعاؤه في دفع كيد الأعداء",
    "Repelling the plots of enemies",
  ],
  [50, "50-his-supplication-in-fear", "دعاؤه في الرهبة", "In fear of God"],
  [51, "51-in-pleading-and-abasement", "دعاؤه في التضرع والاستكانة", "In pleading and abasement"],
  [52, "52-his-supplication-in-imploring-god", "دعاؤه في الإلحاح على الله", "In imploring God"],
  [53, "53-abasing-himself-before-god", "دعاؤه في التذلل", "In abasing himself before God"],
  [54, "54-removal-of-worries", "دعاؤه في استكشاف الهموم", "For the removal of worries"],
];

export const TITLES: Record<DuaGroup["id"], readonly Title[]> = {
  duas: [
    ["dua-aahad", "دعاء العهد", "Dua al-Ahd"],
    ["dua-hujjat", "دعاء الفرج (اللهم كن لوليك)", "Dua al-Faraj (Allahumma kun li-waliyyik)"],
    ["dua-kumayl", "دعاء كميل", "Dua Kumayl"],
    ["dua-tawassul", "دعاء التوسل", "Dua Tawassul"],
    ["dua-nudbah", "دعاء الندبة", "Dua Nudbah"],
    ["dua-hadithkisa", "حديث الكساء", "Hadith al-Kisa"],
    ["dua-jawshan-kabir", "دعاء الجوشن الكبير", "Dua Jawshan Kabir"],
    ["dua-jawshan-sagheer", "دعاء الجوشن الصغير", "Dua Jawshan Saghir"],
    ["dua-mashlool", "دعاء المشلول", "Dua Mashlul"],
    ["dua-mujeer", "دعاء المجير", "Dua Mujir"],
    ["dua-noor", "دعاء النور", "Dua Nur"],
    ["dua-wahda", "دعاء الوحدة", "Dua Wahda"],
    ["dua-makaramakhlaq", "دعاء مكارم الأخلاق", "Dua Makarim al-Akhlaq"],
    ["dua-tawba", "دعاء التوبة", "Dua of Repentance (Tawba)"],
    ["dua-munajat-taibeen", "مناجاة التائبين", "Munajat of the Repenters"],
    [
      "dua-munajat-ali-kufa",
      "مناجاة الإمام علي في مسجد الكوفة",
      "Munajat of Imam Ali in the mosque of Kufa",
    ],
    ["dua-arafat", "دعاء الإمام الحسين يوم عرفة", "Dua Arafah of Imam Husayn"],
  ],
  ziyarat: [
    ["ziyarat-ashura", "زيارة عاشوراء", "Ziyarat Ashura"],
    ["ziyarat-warith", "زيارة وارث", "Ziyarat Warith"],
    ["ziyarat-aminallah-imam-ali", "زيارة أمين الله", "Ziyarat Aminullah"],
    ["ziyarat-aal-yaseen", "زيارة آل ياسين", "Ziyarat Al Yasin"],
    ["ziyarat-fatima-zahra", "زيارة السيدة فاطمة الزهراء", "Ziyarah of Lady Fatimah al-Zahra"],
    ["ziyarat-ladykhadija", "زيارة السيدة خديجة", "Ziyarah of Lady Khadijah"],
  ],
  week: [
    ["dua-saturday", "دعاء يوم السبت", "Dua for Saturday"],
    ["ziyarat-saturday", "زيارة يوم السبت", "Ziyarah for Saturday"],
    ["dua-sunday", "دعاء يوم الأحد", "Dua for Sunday"],
    ["ziyarat-sunday", "زيارة يوم الأحد", "Ziyarah for Sunday"],
    ["dua-monday", "دعاء يوم الاثنين", "Dua for Monday"],
    ["ziyarat-monday", "زيارة يوم الاثنين", "Ziyarah for Monday"],
    ["dua-tuesday", "دعاء يوم الثلاثاء", "Dua for Tuesday"],
    ["ziyarat-tuesday", "زيارة يوم الثلاثاء", "Ziyarah for Tuesday"],
    ["dua-wednesday", "دعاء يوم الأربعاء", "Dua for Wednesday"],
    ["ziyarat-wednesday", "زيارة يوم الأربعاء", "Ziyarah for Wednesday"],
    ["dua-thursday", "دعاء يوم الخميس", "Dua for Thursday"],
    ["ziyarat-thursday", "زيارة يوم الخميس", "Ziyarah for Thursday"],
    ["dua-friday", "دعاء يوم الجمعة", "Dua for Friday"],
    ["ziyarat-friday", "زيارة يوم الجمعة", "Ziyarah for Friday"],
  ],
  eid: [
    ["dua-eid-takbirat", "تكبيرات العيد", "Takbir of Eid"],
    ["dua-qunoot-eid", "قنوت صلاة العيد", "Qunut of the Eid prayer"],
    [
      "dua-eid-maghrib-isha",
      "دعاء ليلة العيد بعد المغرب والعشاء",
      "Dua on the night of Eid, after Maghrib and Isha",
    ],
    ["ziyarat-imam-hussayn-eid", "زيارة الإمام الحسين في العيد", "Ziyarah of Imam Husayn on Eid"],
  ],
  ramadan: [
    ["dua-iftar", "دعاء الإفطار", "Dua for iftar"],
    ["dua-iftitah", "دعاء الافتتاح", "Dua Iftitah"],
    ["dua-abu-hamza-thumali", "دعاء أبي حمزة الثمالي", "Dua Abu Hamza al-Thumali"],
    ["dua-baha", "دعاء البهاء", "Dua al-Baha"],
    ["dua-ya-aliyu-ya-azeem", "دعاء يا علي يا عظيم", "Dua Ya Aliyyu Ya Azim"],
    [
      "dua-allahhuma-adhkil-ala",
      "دعاء اللهم أدخل على أهل القبور السرور",
      "Dua Allahumma adkhil ala ahl al-qubur",
    ],
    [
      "dua-allahuma-arzukni",
      "دعاء اللهم ارزقني حج بيتك الحرام",
      "Dua Allahumma urzuqni hajja baytik al-haram",
    ],
    ["dua-al-hajj", "دعاء الحج", "Dua al-Hajj"],
    ["dua-tasbih-suhoor", "تسبيح السحر", "Tasbih at suhur"],
    ["dua-ya-uddati", "دعاء يا عدتي", "Dua Ya Uddati"],
    ["dua-ya-mafzai", "دعاء يا مفزعي", "Dua Ya Mafza‘i"],
    ["dua-nabi-idris", "دعاء النبي إدريس", "Dua of the Prophet Idris"],
    ["dua-amaal-quran", "دعاء رفع المصاحف", "Dua on raising the Qur’an"],
    [
      "ziyarat-laylatul-qadr",
      "زيارة الإمام الحسين ليلة القدر",
      "Ziyarah of Imam Husayn on Laylat al-Qadr",
    ],
    ...RAMADAN_DAYS.map((day): Title => [
      `dua-ramadan-${day}`,
      `دعاء اليوم ${day} من شهر رمضان`,
      `Dua for day ${day} of Ramadan`,
    ]),
  ],
  sahifa: [
    ...SAHIFA.map(([number, slug, ar, en]): Title => [
      slug,
      `${number}. ${ar}`,
      `${number}. ${en}`,
      `sahifa-${number}`,
    ]),
    ["55-one-of-his-glorifications", "من تسبيحه", "One of his glorifications", "sahifa-tasbih"],
  ],
};

/**
 * The reciters, by the names duas.pro has in Latin letters. Most of its Arabic
 * names are empty or were lost to question marks.
 */
export const RECITER_NAMES: Readonly<Record<string, string>> = {
  "Abdul Rasul Al-Hussaini": "عبد الرسول الحسيني",
  "AbdulHai Qambar": "عبد الحي قمبر",
  "Abu Thar Al-Halawaji": "أبو ذر الحلواجي",
  "Ali Fani": "علي فاني",
  "Ali Raza Rizvi": "علي رضا رضوي",
  "Hussain Al-Akraf": "حسين الأكرف",
  "Hussein Ghareeb": "حسين غريب",
  "Mahdi Rasouli": "مهدي رسولي",
  "Mohsen Farahmand Azad": "محسن فرهمند آزاد",
  "Mula Ali Boumad": "ملا علي بوحمد",
  "Murtada al-Qureish": "مرتضى قريش",
  "Murtaza Quraish": "مرتضى قريش",
  Unknown: "قارئ غير معروف",
  "Usama Al Attar": "أسامة العطار",
};
