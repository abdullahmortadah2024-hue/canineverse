"use client";

import { useEffect, useState } from "react";
import { Globe2, BookOpen, Trophy, Sparkles, Heart, Send } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { bi, type AppLang } from "@/modules/i18n/localization";

interface ChampionshipEntry {
  id: string;
  petId: string;
  petName: string;
  breedLabel: string;
  season: string;
  category: "photography" | "obedience" | "agility";
  titleAr: string;
  imageUrl: string;
  votesCount: number;
}

const WORLD_BREED_HOTSPOTS = [
  { id: "saluki", nameAr: "السلوقي العربي", nameEn: "Arabian Saluki", regionAr: "الجزيرة العربية والشام", regionEn: "Arabian Peninsula", x: 560, y: 215, storyAr: "أقدم سلالة صيد عربية موثقة عبر الآلاف السنين، متكيفة مع الصحراء والحرارة العالية.", storyEn: "Ancient Arabian sighthound documented for millennia across desert climates.", badgeAr: "تراثي أصيل", badgeEn: "Regional Heritage" },
  { id: "golden-retriever", nameAr: "جولدن ريتريفر", nameEn: "Golden Retriever", regionAr: "اسكتلندا", regionEn: "Scotland, UK", x: 425, y: 125, storyAr: "طُوّرت في المرتفعات الاسكتلندية لاسترداد الطرائد بلطف ودقة، وأصبحت رمزاً عالمياً للعائلات.", storyEn: "Bred in the Scottish Highlands for gentle water retrieval and global family therapy work.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" },
  { id: "german-shepherd", nameAr: "جيرمان شيبرد", nameEn: "German Shepherd", regionAr: "ألمانيا", regionEn: "Germany", x: 465, y: 140, storyAr: "نشأت في ألمانيا عام 1899 ككلب رعي وخدمة مثالي في الشرطة والإنقاذ.", storyEn: "Developed in 1899 Germany as an all-purpose herding, police, and search-and-rescue partner.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" },
  { id: "husky", nameAr: "سايبريان هاسكي", nameEn: "Siberian Husky", regionAr: "سيبيريا", regionEn: "Siberia", x: 690, y: 95, storyAr: "سلالة قطبية أسطورية لجرّ الزلاجات لمسافات شاسعة بكفاءة استثنائية.", storyEn: "Legendary Chukchi sled dog engineered for extreme endurance in polar climates.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" },
  { id: "shiba-inu", nameAr: "شيبا إينو", nameEn: "Shiba Inu", regionAr: "اليابان", regionEn: "Japan", x: 775, y: 185, storyAr: "من كنوز التراث الياباني القديمة؛ كلب رشيق مستقل كان يرافق صيادي الجبال.", storyEn: "Designated Japanese natural treasure prized for agility and mountain hunting.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" },
  { id: "chihuahua", nameAr: "تشيواوا", nameEn: "Chihuahua", regionAr: "المكسيك", regionEn: "Mexico", x: 205, y: 220, storyAr: "أصغر سلالة معترف بها عالمياً، ترتبط تاريخياً بحضارة التولتك في أمريكا الوسطى.", storyEn: "The world's smallest breed with Mesoamerican Toltec heritage.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" },
  { id: "basenji", nameAr: "باسنجي", nameEn: "Basenji", regionAr: "الكونغو", regionEn: "Central Africa", x: 485, y: 280, storyAr: "يُعرف بـ الكلب الذي لا ينبح في أفريقيا الوسطى ويصدر أصواتاً موسيقية خاصة.", storyEn: "Central Africa's famous 'barkless' hound known for yodel-like vocalizations.", badgeAr: "تراثي أفريقي", badgeEn: "African Heritage" },
  { id: "australian-shepherd", nameAr: "أستراليان شيبرد", nameEn: "Australian Shepherd", regionAr: "أمريكا وأستراليا", regionEn: "USA / Pacific", x: 770, y: 345, storyAr: "نجم بطولات الأجيليتي والقفز العالمية بفضل ذكائه الاستثنائي وسرعة استجابته.", storyEn: "Agility championship superstar renowned for speed and problem-solving intellect.", badgeAr: "AKC / FCI", badgeEn: "AKC / FCI" }
];

export function CanineverseSignatureHub({
  user,
  lang,
  onOpenAuth
}: {
  user: AuthUser | null;
  lang: AppLang;
  onOpenAuth: () => void;
}) {
  const [subTab, setSubTab] = useState<"world" | "story" | "championships">("world");
  const [selectedPinId, setSelectedPinId] = useState<string>("saluki");

  const [pets, setPets] = useState<Array<{ id: string; name: string; breedLabel: string; personalityTag: string }>>([]);
  const [storyPetId, setStoryPetId] = useState("");
  const [storyTheme, setStoryTheme] = useState<"desert_explorer" | "space_academy" | "sea_guardian">("desert_explorer");
  const [chapters, setChapters] = useState<Array<{ title: string; body: string; moral: string }>>([]);

  const [entries, setEntries] = useState<ChampionshipEntry[]>([]);
  const [champCategory, setChampCategory] = useState<"photography" | "obedience" | "agility">("photography");
  const [champTitle, setChampTitle] = useState("");
  const [champPetId, setChampPetId] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function loadAll() {
    const [pRes, cRes] = await Promise.all([
      fetch("/api/pets").then((r) => r.json()).catch(() => ({ pets: [] })),
      fetch("/api/championships").then((r) => r.json()).catch(() => ({ entries: [] }))
    ]);
    const petList = pRes.pets || [];
    setPets(petList);
    if (petList[0]) {
      setStoryPetId((prev) => prev || petList[0].id);
      setChampPetId((prev) => prev || petList[0].id);
    }
    setEntries(cRes.entries || []);
  }

  useEffect(() => {
    loadAll();
  }, [user]);

  const activePin = WORLD_BREED_HOTSPOTS.find((b) => b.id === selectedPinId) || WORLD_BREED_HOTSPOTS[0];

  function generateStory() {
    const pet = pets.find((p) => p.id === storyPetId) || {
      name: bi(lang, "صقر", "Saqr"),
      breedLabel: bi(lang, "السلوقي العربي", "Arabian Saluki"),
      personalityTag: bi(lang, "المستكشف النبيل", "Noble Explorer")
    };
    const themesAr = {
      desert_explorer: [
        { title: "الفصل 1: نداء الكثبان الذهبية", body: `استيقظ ${pet.name} (${pet.breedLabel}) عند الفجر حاملاً شارة "${pet.personalityTag}" متتبعاً أثراً نحو الواحة المخفية.`, moral: "الشجاعة تبدأ بخطوة هادئة." },
        { title: "الفصل 2: لغز النجم الشمالي", body: `قاد ${pet.name} القافلة التائهة بذكائه وتدريبه الهادئ حتى برّ الأمان عند الغروب.`, moral: "التدريب الإيجابي يصنع قائداً رحيماً." },
        { title: "الفصل 3: وسام حامي الواحة", body: `كوفئ ${pet.name} بقلادة ذهبية وماء بارد تحت النخيل لتُخلد قصته في عالم Canineverse.`, moral: "الوفاء أعظم مغامرة." }
      ],
      space_academy: [
        { title: `الفصل 1: القائد ${pet.name} في المحطة المدارية`, body: `انضم ${pet.name} إلى أكاديمية الكلاب الفضائية مرتدياً خوذة مصممة لسلالته.`, moral: "الفضول العلمي يناسبه الانضباط." },
        { title: "الفصل 2: مهمة انعدام الجاذبية", body: `جمع ${pet.name} الكبسولات الطافية في 45 ثانية متفوقاً في الاختبار.`, moral: "التحفيز الذهني يزدهر في كل بيئة." },
        { title: "الفصل 3: العودة للأرض", body: `عاد ${pet.name} إلى حديقته المفضلة حاملاً لقب رائد الفضاء الأول.`, moral: "مهما ارتفعنا، المنزل هو الأجمل." }
      ],
      sea_guardian: [
        { title: "الفصل 1: نسمات الميناء الفيروزي", body: `راقب ${pet.name} الأمواج الصباحية بصفته حارس الشاطئ اللطيف.`, moral: "اليقظة الهادئة تحمي الجميع." },
        { title: "الفصل 2: إنقاذ الصندوق الخشبي", body: `اندفع ${pet.name} لاستعادة حقيبة طفل تطفو قرب الشاطئ بسلام تام.`, moral: "القوة الحقيقية متزنة ورحيمة." },
        { title: "الفصل 3: غروب الأبطال", body: `جلس ${pet.name} مع مالكه وسط تصفيق رواد الشاطئ الصديق للكلاب.`, moral: "كل يوم يحمل فرصة لعمل نبيل." }
      ]
    };
    const themesEn = {
      desert_explorer: [
        { title: "Chapter 1: Call of the Golden Dunes", body: `${pet.name} (${pet.breedLabel}) woke at dawn wearing the "${pet.personalityTag}" badge and caught a trail toward a hidden oasis.`, moral: "Courage begins with calm focus." },
        { title: "Chapter 2: Riddle of the North Star", body: `Using calm recall training, ${pet.name} guided the wandering caravan safely home at dusk.`, moral: "Positive training builds gentle leaders." },
        { title: "Chapter 3: Guardian of the Oasis", body: `${pet.name} earned a golden collar tag beneath the date palms—immortalized in Canineverse.`, moral: "Loyalty is the greatest adventure." }
      ],
      space_academy: [
        { title: `Chapter 1: Captain ${pet.name} on Orbit Station`, body: `${pet.name} joined the first Canine Orbital Academy with custom gear.`, moral: "Curiosity thrives on teamwork." },
        { title: "Chapter 2: Zero-G Treat Mission", body: `${pet.name} retrieved all floating capsules in 45 seconds flat.`, moral: "Enrichment keeps minds sharp everywhere." },
        { title: "Chapter 3: Splashdown Home", body: `${pet.name} returned to the local park as the fleet's top navigator.`, moral: "No planet beats home." }
      ],
      sea_guardian: [
        { title: "Chapter 1: Turquoise Harbor Dawn", body: `${pet.name} patrolled the morning surf with calm confidence.`, moral: "Calm awareness protects everyone." },
        { title: "Chapter 2: Rescuing the Drift Box", body: `${pet.name} swiftly retrieved a drifting beach bag safely back to shore.`, moral: "True strength is always gentle." },
        { title: "Chapter 3: Heroes at Sunset", body: `${pet.name} rested on warm sand beside you at the dog-friendly bay.`, moral: "Every walk holds a noble moment." }
      ]
    };
    setChapters(lang === "en" ? themesEn[storyTheme] : themesAr[storyTheme]);
  }

  async function submitChampionship(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { onOpenAuth(); return; }
    setStatusMsg(null);
    const res = await fetch("/api/championships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ petId: champPetId, category: champCategory, titleAr: champTitle })
    });
    const j = await res.json();
    if (!res.ok) { setStatusMsg(j.error || bi(lang, "تعذر إرسال المشاركة.", "Failed to submit entry.")); return; }
    setChampTitle("");
    setStatusMsg(bi(lang, "تم تسجيل مشاركة كلبك في بطولة Canineverse 2026-Q4!", "Championship entry registered for 2026-Q4!"));
    loadAll();
  }

  async function voteEntry(entryId: string) {
    const res = await fetch("/api/championships", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId })
    });
    const j = await res.json();
    if (res.ok) {
      setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, votesCount: j.votesCount } : e)));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" />
            <span>{bi(lang, "عالم وقصص وبطولات Canineverse الحصرية", "Canineverse World, Stories & Championships")}</span>
          </h2>
          <p className="text-xs text-slate-500">
            {bi(lang, "خريطة أصول السلالات العالمية + مولّد القصص التفاعلي + بطولات المجتمع المصوّت عليها.", "Interactive global breed origins map, custom story studio & live voted championships.")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => setSubTab("world")} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === "world" ? "bg-amber-500 text-white" : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"}`}>
            <Globe2 className="w-4 h-4" /> Canineverse World
          </button>
          <button onClick={() => setSubTab("story")} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === "story" ? "bg-amber-500 text-white" : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"}`}>
            <BookOpen className="w-4 h-4" /> Dog Story Universe
          </button>
          <button onClick={() => setSubTab("championships")} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === "championships" ? "bg-amber-500 text-white" : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"}`}>
            <Trophy className="w-4 h-4" /> World Championships
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      {subTab === "world" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-950 text-white rounded-3xl p-5 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-black">{bi(lang, "الخريطة الجغرافية التفاعلية لأصول السلالات حول العالم", "Interactive Global Breed Origins Map")}</strong>
              <span className="text-[10px] px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-bold">{bi(lang, "انقر على أي نقطة موطن", "Click any origin pin")}</span>
            </div>
            <svg viewBox="0 0 900 420" className="w-full h-auto rounded-2xl bg-gradient-to-b from-slate-900 to-sky-950/80 border border-slate-800">
              <path d="M90,90 L280,85 L310,175 L235,235 L180,220 L110,165 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              <path d="M235,245 L325,260 L300,375 L240,385 L220,305 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              <path d="M405,85 L525,75 L540,165 L410,170 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              <path d="M425,190 L535,195 L550,315 L475,355 L420,260 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              <path d="M530,90 L805,80 L815,245 L685,270 L545,220 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              <path d="M715,295 L830,300 L820,385 L725,380 Z" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />

              {WORLD_BREED_HOTSPOTS.map((pin) => {
                const active = pin.id === activePin.id;
                return (
                  <g key={pin.id} onClick={() => setSelectedPinId(pin.id)} className="cursor-pointer">
                    {active && <circle cx={pin.x} cy={pin.y} r="18" fill="rgba(245,158,11,0.28)" />}
                    <circle cx={pin.x} cy={pin.y} r={active ? 9 : 6} fill={active ? "#f59e0b" : "#38bdf8"} stroke="#ffffff" strokeWidth="2" />
                    <text x={pin.x} y={pin.y - 12} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold">
                      {bi(lang, pin.nameAr, pin.nameEn)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[11px] font-bold">
              {bi(lang, activePin.badgeAr, activePin.badgeEn)}
            </span>
            <h3 className="text-2xl font-black">{bi(lang, activePin.nameAr, activePin.nameEn)}</h3>
            <p className="text-xs font-bold text-sky-600 dark:text-sky-400">{bi(lang, "الموطن التاريخي:", "Historical Origin:")} {bi(lang, activePin.regionAr, activePin.regionEn)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{bi(lang, activePin.storyAr, activePin.storyEn)}</p>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 block mb-2">{bi(lang, "اختر موطناً آخر بسرعة:", "Quick Origin Select:")}</span>
              <div className="flex flex-wrap gap-1.5">
                {WORLD_BREED_HOTSPOTS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPinId(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${p.id === activePin.id ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}
                  >
                    {bi(lang, p.nameAr, p.nameEn)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "story" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs font-bold block mb-1">{bi(lang, "بطل القصة (من ملفاتك)", "Story Hero (From Profile)")}</label>
              <select value={storyPetId} onChange={(e) => setStoryPetId(e.target.value)} className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                {pets.length === 0 ? (
                  <option value="">{bi(lang, "صقر — السلوقي العربي (نموذج افتراضي)", "Saqr — Arabian Saluki (Demo)")}</option>
                ) : (
                  pets.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.breedLabel}</option>)
                )}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">{bi(lang, "عالم المغامرة", "Story Theme")}</label>
              <select value={storyTheme} onChange={(e) => setStoryTheme(e.target.value as typeof storyTheme)} className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                <option value="desert_explorer">{bi(lang, "مغامرة الكثبان والواحة العربية", "Golden Dunes & Oasis")}</option>
                <option value="space_academy">{bi(lang, "أكاديمية Canineverse الفضائية", "Canineverse Orbital Academy")}</option>
                <option value="sea_guardian">{bi(lang, "حارس الميناء الفيروزي", "Turquoise Harbor Guardian")}</option>
              </select>
            </div>
            <button onClick={generateStory} className="px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold">
              {bi(lang, "توليد قصة مصورة بـ 3 فصول", "Generate 3-Chapter Story")}
            </button>
          </div>

          {chapters.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {chapters.map((ch, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-white dark:from-slate-800 dark:to-slate-900 border border-amber-200/70 dark:border-slate-700 space-y-2">
                  <span className="text-[10px] font-black text-amber-600 dark:text-amber-400">CHAPTER 0{idx + 1}</span>
                  <h4 className="font-black text-sm">{ch.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ch.body}</p>
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 pt-2 border-t border-amber-200/50 dark:border-slate-700">
                    {bi(lang, "الحكمة:", "Lesson:")} {ch.moral}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === "championships" && (
        <div className="space-y-5">
          <form onSubmit={submitChampionship} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs font-bold block mb-1">{bi(lang, "الكلب المشارك", "Competing Dog")}</label>
              <select aria-label={bi(lang, "اختر الكلب المشارك", "Select participating dog")} value={champPetId} onChange={(e) => setChampPetId(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="champ-category-select" className="text-xs font-bold block mb-1">{bi(lang, "الفئة الموسمية", "Season Category")}</label>
              <select id="champ-category-select" value={champCategory} onChange={(e) => setChampCategory(e.target.value as typeof champCategory)} className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                <option value="photography">{bi(lang, "أفضل لقطة تصوير (Photography)", "Photography")}</option>
                <option value="obedience">{bi(lang, "أعلى تحكم وطاعة (Obedience)", "Obedience")}</option>
                <option value="agility">{bi(lang, "أسرع رشاقة ووثب (Agility)", "Agility")}</option>
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label htmlFor="champ-entry-title" className="text-xs font-bold block mb-1">{bi(lang, "عنوان المشاركة في بطولة 2026-Q4", "2026-Q4 Entry Title")}</label>
              <input id="champ-entry-title" value={champTitle} onChange={(e) => setChampTitle(e.target.value)} placeholder={bi(lang, "مثال: قفزة بطل الحديقة في ثوانٍ…", "e.g. Fastest park agility sprint…")} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" required />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" aria-hidden="true" /> {bi(lang, "رشّح كلبك للبطولة", "Submit Entry")}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {entries.map((entry, idx) => (
              <div key={entry.id} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col">
                <div className="relative h-44 bg-slate-100 dark:bg-slate-800">
                  <img src={entry.imageUrl} alt={entry.petName} width={400} height={176} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  <span className="absolute top-3 end-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-black tabular-nums">
                    #{idx + 1} · {entry.category}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="font-black text-sm">{entry.titleAr}</h4>
                    <p className="text-xs text-slate-500">{entry.petName} · {entry.breedLabel}</p>
                  </div>
                  <button type="button" onClick={() => voteEntry(entry.id)} className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 hover:text-white text-amber-700 dark:text-amber-300 text-xs font-black flex items-center justify-center gap-1.5 transition-colors tabular-nums">
                    <Heart className="w-3.5 h-3.5" aria-hidden="true" /> {bi(lang, `صوّت الآن (${entry.votesCount})`, `Vote (${entry.votesCount})`)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
