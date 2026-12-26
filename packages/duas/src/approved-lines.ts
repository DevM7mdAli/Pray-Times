/**
 * The only lines that do not say what duas.pro says. The project's owner looked
 * at each one on screen and approved it. Never add a line without the same
 * approval: a slip in the source is for duas.pro to correct.
 */
export type ApprovedLine = {
  id: string;
  /** duas.pro's own number for the line. */
  line: number;
  source: string;
  approved: string;
};

export const APPROVED_LINES: readonly ApprovedLine[] = [
  // duas.pro has these three instructions in English only, with a star for the Arabic.
  { id: "dua-iftar", line: 3, source: "*", approved: "روي أن الإمام علي (ع) كان يقول عند إفطاره:" },
  { id: "dua-iftar", line: 5, source: "*", approved: "يقال عند أول لقمة من الطعام:" },
  {
    id: "dua-iftar",
    line: 7,
    source: "*",
    approved: "روي عن النبي (ص) أن من صام وقال هذا الدعاء عند إفطاره خرج من ذنوبه كيوم ولدته أمه:",
  },
  // A Latin z inside the word, which shows as an empty box.
  {
    id: "sahifa-7",
    line: 11,
    source: "وَأَنْتَ الْمَفzَعُ فِي الْمُلِمَّاتِ ،",
    approved: "وَأَنْتَ الْمَفْزَعُ فِي الْمُلِمَّاتِ،",
  },
  // The first letter is missing.
  {
    id: "dua-ramadan-3",
    line: 2,
    source: "للّهُمّ ارْزُقْنِي فِيهِ الذّهْنَ وَالتّنْبِيهَ،",
    approved: "اللّهُمّ ارْزُقْنِي فِيهِ الذّهْنَ وَالتّنْبِيهَ،",
  },
  // The preposition is missing.
  {
    id: "ziyarat-ladykhadija",
    line: 6,
    source: "السَّلاَم عَلَيْكِ يَا اَوَّلَ مَنْ صَدَّقَتْ ِرَسُوْلِ اللهِ مِنَ النِّسَآءِ",
    approved: "السَّلاَم عَلَيْكِ يَا اَوَّلَ مَنْ صَدَّقَتْ بِرَسُوْلِ اللهِ مِنَ النِّسَآءِ",
  },
  // The word is typed in Latin letters.
  {
    id: "sahifa-29",
    line: 6,
    source: "وَهَبْ لَنَا يَقِيناً صَادِقاً تَكْفِينا بِهِ MIN مَؤونَةِ الطَّلَبِ،",
    approved: "وَهَبْ لَنَا يَقِيناً صَادِقاً تَكْفِينا بِهِ مِنْ مَؤونَةِ الطَّلَبِ،",
  },
  // A Latin S in place of the first letter, which shows as an empty box.
  {
    id: "sahifa-47",
    line: 386,
    source: "وَتَمِّمْ Sُبُوغَ نِعْمَتِكَ عَلَيَّ، وَظَاهِرْ كَرَامَاتِهَا لَدَيَّ،",
    approved: "وَتَمِّمْ سُبُوغَ نِعْمَتِكَ عَلَيَّ، وَظَاهِرْ كَرَامَاتِهَا لَدَيَّ،",
  },
  // The first letter is missing.
  {
    id: "dua-munajat-ali-kufa",
    line: 3,
    source:
      "َللّـهُمَّ إِنّي أَسْأَلُكَ الأَمَانَ يَوْمَ لا يَنْفَعُ مالٌ  وَلابَنُونَ إِلاّ مَنْ أَتَىٰ اللهَ بِقَلْبٍ سَليمٍ،",
    approved:
      "اَللّـهُمَّ إِنّي أَسْأَلُكَ الأَمَانَ يَوْمَ لا يَنْفَعُ مالٌ  وَلابَنُونَ إِلاّ مَنْ أَتَىٰ اللهَ بِقَلْبٍ سَليمٍ،",
  },
];
