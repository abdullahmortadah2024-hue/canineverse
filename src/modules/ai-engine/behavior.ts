import { z } from "zod";

export const BehaviorInputSchema = z.object({
  tailPosture: z.enum(["relaxed_wag", "high_stiff", "tucked_low", "play_bow"]),
  earAndFace: z.enum(["soft_relaxed", "whale_eye_lip_lick", "pinned_back", "hyper_alert"]),
  context: z.enum(["door_guests", "leash_walk", "alone_home", "playing_dogs", "handling_food"]),
  ageMonths: z.number().min(2).max(240).default(18),
  lang: z.enum(["ar", "en"]).default("ar")
});

export interface BehaviorAnalysis {
  stateTitleAr: string;
  riskLevel: "calm" | "stress_calming" | "high_arousal_warning";
  confidencePct: number;
  interpretationAr: string;
  coachPlan3Days: string[];
  avoidAr: string;
  limitsNoteAr: string;
}

export function analyzeCanineBehavior(raw: z.input<typeof BehaviorInputSchema>): BehaviorAnalysis {
  const input = BehaviorInputSchema.parse(raw);
  const en = input.lang === "en";

  const isWarning =
    input.tailPosture === "high_stiff" ||
    input.earAndFace === "whale_eye_lip_lick" ||
    (input.context === "handling_food" && input.earAndFace !== "soft_relaxed");

  const isStress = input.tailPosture === "tucked_low" || input.earAndFace === "pinned_back" || input.context === "alone_home";

  if (isWarning) {
    return {
      stateTitleAr: en ? "High Arousal / Resource Guarding Warning" : "مؤشر توتر حاد أو حراسة موارد (تحذير ما قبل الاندفاع)",
      riskLevel: "high_arousal_warning",
      confidencePct: 82,
      interpretationAr: en
        ? "Signals such as a stiff high tail, whale eye, or lip licking indicate discomfort and space/resource defense."
        : "تشير الإشارات الجسدية (مثل تيبّس الذيل المرتفع أو بياض العين ولعق الشفاه) إلى أن الكلب غير مرتاح ويدافع عن مساحته أو موارده.",
      coachPlan3Days: en
        ? [
            "Day 1: Give immediate physical space and stop approaching while eating or guarding items.",
            "Day 2: Practice positive Trade-Up by tossing higher-value treats from a safe distance.",
            "Day 3: Record the exact threshold distance where tension begins and reward calm looks."
          ]
        : [
            "اليوم 1: أمنح الكلب مساحة آمنة بعيداً عن الازدحام وتوقف فوراً عن الاقتراب أثناء الأكل أو الموارد.",
            "اليوم 2: ابدأ تمرين التبادل الإيجابي (Trade-Up) برمي مكافأة أعلى قيمة من مسافة آمنة دون أخذ الغرض قسراً.",
            "اليوم 3: سجّل المسافة التي يبدأ عندها التوتر واحفظها كـ (عتبة أمان) مع تعزيز الهدوء."
          ],
      avoidAr: en
        ? "Never punish growling—it is an honest warning signal; suppressing it can lead to sudden bites."
        : "تجنب معاقبة الهدير (Growling) لأنه جرس الإنذار الصادق؛ إسكات التحذير يؤدي للعض المفاجئ لاحقاً.",
      limitsNoteAr: en
        ? "Behavioral estimate only; recurring aggression requires in-person evaluation with a certified behaviorist."
        : "تقدير سلوكي إرشادي؛ الحالات المتكررة أو العدوانية تتطلب تقييماً حضورياً مع أخصائي سلوك معتمد."
    };
  }

  if (isStress) {
    return {
      stateTitleAr: en ? "Fear Anxiety / Calming Signals" : "قلق خوف أو إشارات تهدئة ذاتية",
      riskLevel: "stress_calming",
      confidencePct: 79,
      interpretationAr: en
        ? "A tucked tail or pinned-back ears reflect fear or emotional fatigue as the dog tries to de-escalate."
        : "انخفاض الذيل أو تراجع الأذنين يعكسان خوفاً أو إرهاقاً نفسياً؛ الكلب يحاول تجنب المواجهة وتهدئة نفسه.",
      coachPlan3Days: en
        ? [
            "Day 1: Lower environmental triggers and provide a quiet retreat without forcing greetings.",
            "Day 2: Run 5-minute confidence-building nosework games to reduce stress.",
            "Day 3: Gradually expose from a comfortable distance paired with continuous high-value rewards."
          ]
        : [
            "اليوم 1: خفف شدة المثيرات ووفر مأوى هادئاً دون إجباره على التفاعل مع الغرباء.",
            "اليوم 2: طبّق جلسات 5 دقائق لتمارين الثقة والشم (Nosework) لخفض هرمون الكورتيزول.",
            "اليوم 3: التدرج البطيء في التعرض للمثير من مسافة مريحة مع مكافآت مستمرة."
          ],
      avoidAr: en
        ? "Do not force an anxious dog to greet strangers, approach other dogs, or accept tight hugs."
        : "لا تجبر الكلب الخائف على الاقتراب من الغرباء أو الكلاب الأخرى أو احتضانه بقوة.",
      limitsNoteAr: en
        ? "If anxiety or separation distress persists, consult a veterinarian to rule out physical pain."
        : "إذا استمر الخوف أو قلق الانفصال رغم التدرج، راجع طبيباً بيطرياً لاستبعاد الألم العضوي."
    };
  }

  return {
    stateTitleAr: en ? "Relaxed, Social & Ready to Learn" : "حالة اجتماعية منفتحة ومستعدة للتفاعل والتعلم",
    riskLevel: "calm",
    confidencePct: 86,
    interpretationAr: en
      ? "Soft facial tension, relaxed tail, or play bow indicate emotional balance and strong readiness for training."
      : "ارتخاء الوجه والذيل أو انحناءة اللعب علامات توازن عاطفي واستعداد ممتاز لجلسات التدريب أو اللعب الإيجابي.",
    coachPlan3Days: en
      ? [
          `Day 1 (Age ${input.ageMonths}m): Channel calm energy into a 5-min clicker session on focus & stay.`,
          "Day 2: Add one mild indoor distraction and reinforce calm check-ins.",
          "Day 3: Reward voluntary eye contact during neighborhood leash walks."
        ]
      : [
          `اليوم 1 (عمر ${input.ageMonths} شهراً): استثمر الهدوء بجلسة Clicker لمدة 5 دقائق على أمر الثبات والتركيز.`,
          "اليوم 2: أضف مشتتاً بسيطاً في المنزل وكافئ الالتزام بالهدوء.",
          "اليوم 3: كافئ المبادرة الهادئة أثناء النزهة بالمقود."
        ],
    avoidAr: en
      ? "Keep sessions under 7 minutes to maintain peak enthusiasm and prevent mental fatigue."
      : "تجنب إطالة الجلسة لأكثر من 7 دقائق متواصلة حتى لا يفقد الكلب حماسه.",
    limitsNoteAr: en
      ? "Behavioral interpretation reflects current observation inputs and may shift with context."
      : "التفسير السلوكي يعتمد على مدخلات الملاحظة الآنية وقد يتغير بتغير السياق البيئي."
  };
}
