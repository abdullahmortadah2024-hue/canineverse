export interface SymptomItem {
  id: string;
  system: "gi" | "resp" | "neuro" | "ortho" | "skin" | "toxin";
  systemAr: string;
  systemEn: string;
  labelAr: string;
  labelEn: string;
  severity: "emergency" | "urgent" | "monitor";
  noteAr: string;
  noteEn: string;
}

export const SYMPTOMS_LIST: SymptomItem[] = [
  { id: "sym-bloat", system: "gi", systemAr: "الهضمي والبطن", systemEn: "GI & Abdomen", labelAr: "انتفاخ بطن حاد ومفاجئ مع محاولة قيء فاشلة", labelEn: "Sudden tight abdominal distension & unproductive retching", severity: "emergency", noteAr: "اشتباه التواء معدة (GDV) — حالة جراحية حرجة خلال ساعات!", noteEn: "Suspected Gastric Dilatation-Volvulus (GDV) — life-threatening surgical emergency!" },
  { id: "sym-breathing", system: "resp", systemAr: "الجهاز التنفسي", systemEn: "Respiratory", labelAr: "صعوبة تنفس أو ازرقاق اللسان واللثة", labelEn: "Labored breathing or blue/pale gums and tongue", severity: "emergency", noteAr: "نقص أكسجين حاد أو أزمة تنفسية/قلبية طارئة.", noteEn: "Severe hypoxia or cardiopulmonary emergency." },
  { id: "sym-seizure", system: "neuro", systemAr: "الأعصاب والحركة", systemEn: "Neurology", labelAr: "تشنجات عصبية أو ترنح مفاجئ وفقدان توازن", labelEn: "Seizures, collapse, or sudden ataxia", severity: "emergency", noteAr: "تسمم عصبي أو نوبة صرع أو هبوط حاد بسكر الدم.", noteEn: "Possible neurotoxin exposure, epilepsy, or acute hypoglycemia." },
  { id: "sym-toxin", system: "toxin", systemAr: "سموم وإصابات", systemEn: "Toxins & Trauma", labelAr: "ابتلاع مادة سامة (عنب، بصل، زيليتول، دواء بشري)", labelEn: "Known toxin ingestion (grapes, onion, xylitol, human meds)", severity: "emergency", noteAr: "التدخل خلال أول 60 دقيقة لدى البيطري ينقذ الكلى والكبد.", noteEn: "Vet decontamination within 60 minutes can prevent organ failure." },
  { id: "sym-blood", system: "gi", systemAr: "الهضمي والبطن", systemEn: "GI & Abdomen", labelAr: "دم صريح في القيء أو إسهال دموي كريه الرائحة", labelEn: "Frank blood in vomit or foul bloody diarrhea", severity: "emergency", noteAr: "احتمال نزيف هضمي أو فيروس بارفو خاصة في الجراء.", noteEn: "Possible GI hemorrhage or Parvovirus (especially in puppies)." },
  { id: "sym-heatstroke", system: "toxin", systemAr: "سموم وإصابات", systemEn: "Toxins & Trauma", labelAr: "حرارة >40° مع انهيار ولهاث مفرط بعد الحر", labelEn: "Temp >40°C, collapse & heavy panting after heat", severity: "emergency", noteAr: "ضربة شمس! ابدأ التبريد بماء فاتر (غير مثلج) وتوجّه للطوارئ فوراً.", noteEn: "Heatstroke risk! Cool with tepid (not ice-cold) water and rush to ER." },
  { id: "sym-vomit-multi", system: "gi", systemAr: "الهضمي والبطن", systemEn: "GI & Abdomen", labelAr: "قيء أو إسهال متكرر أو مستمر", labelEn: "Repeated or persistent vomiting / diarrhea", severity: "urgent", noteAr: "خطر الجفاف وهبوط السكر خاصة في الجراء والسلالات الصغيرة؛ راجع الطبيب فوراً إذا صاحبه خمول أو رفض ماء.", noteEn: "Rapid dehydration/hypoglycemia risk especially in puppies or small dogs; seek immediate vet care if lethargic or refusing water." },
  { id: "sym-lethargy", system: "neuro", systemAr: "الأعصاب والحركة", systemEn: "Neurology", labelAr: "خمول شديد ورفض تام للطعام والماء ليوم كامل", labelEn: "Severe lethargy & total anorexia for 24h", severity: "urgent", noteAr: "علامة حمى أو عدوى أو ألم حشوي.", noteEn: "Sign of fever, infection, or visceral pain." },
  { id: "sym-limping", system: "ortho", systemAr: "العظام والمفاصل", systemEn: "Orthopedic", labelAr: "عرج مفاجئ أو عدم تحميل الوزن على الطرف", labelEn: "Sudden lameness or non-weight-bearing limb", severity: "urgent", noteAr: "التواء أربطة، تمزق رباط صليبي، أو كسر.", noteEn: "Possible ligament tear (CCL), sprain, or fracture." },
  { id: "sym-ear-shake", system: "skin", systemAr: "الجلد والأذن والعين", systemEn: "Skin, Ear & Eye", labelAr: "هز الرأس المستمر وخدش الأذن مع إفرازات/رائحة", labelEn: "Persistent head shaking, ear scratching or odor", severity: "urgent", noteAr: "التهاب أذن بكتيري أو فطري يحتاج مسحة وقطرة موصوفة.", noteEn: "Bacterial/yeast otitis requiring swab cytology and drops." },
  { id: "sym-eye-squint", system: "skin", systemAr: "الجلد والأذن والعين", systemEn: "Skin, Ear & Eye", labelAr: "إغلاق عين واحدة، احمرار شديد، أو غشاوة قرنية", labelEn: "Squinting one eye, redness, or corneal cloudiness", severity: "urgent", noteAr: "قرحة قرنية أو خدش؛ أي تأخير قد يضر بالبصر.", noteEn: "Corneal ulcer or trauma risk; urgent vet visit preserves vision." },
  { id: "sym-cough", system: "resp", systemAr: "الجهاز التنفسي", systemEn: "Respiratory", labelAr: "سعال متكرر يشبه صوت الاختناق", labelEn: "Persistent honking or gagging cough", severity: "urgent", noteAr: "عدوى تنفسية معدية؛ اعزله عن الكلاب واستشر البيطري.", noteEn: "Possible contagious respiratory infection; isolate from other dogs." },
  { id: "sym-itch", system: "skin", systemAr: "الجلد والأذن والعين", systemEn: "Skin, Ear & Eye", labelAr: "حكة جلدية متوسطة أو قشرة خفيفة دون جروح", labelEn: "Moderate itching or mild flaking without open wounds", severity: "monitor", noteAr: "افحص وجود براغيث أو حساسية طعام أو جفاف جلد.", noteEn: "Check for fleas, food sensitivity, or dry skin." },
  { id: "sym-soft-stool", system: "gi", systemAr: "الهضمي والبطن", systemEn: "GI & Abdomen", labelAr: "ليونة براز لمرة واحدة بعد تغيير مفاجئ للأكل", labelEn: "Single loose stool after sudden diet change", severity: "monitor", noteAr: "ارجع للنظام السابق تدريجياً وقدم ماءً نظيفاً.", noteEn: "Transition back gradually and ensure fresh hydration." }
];

export interface FoodSafetyItem {
  nameAr: string;
  nameEn: string;
  status: "toxic" | "safe" | "caution";
  descAr: string;
  descEn: string;
}

export const FOOD_SAFETY_LIST: FoodSafetyItem[] = [
  { nameAr: "الشوكولاتة والكاكاو", nameEn: "Chocolate & Cocoa", status: "toxic", descAr: "يحتوي على الثيوبرومين والكافيين السامين؛ استخدم حاسبة Merck للتقييم.", descEn: "Contains toxic theobromine and caffeine; use our Merck calculator immediately." },
  { nameAr: "العنب والزبيب", nameEn: "Grapes & Raisins", status: "toxic", descAr: "يسبب فشلاً كلوياً حاداً ومفاجئاً لا يرتبط دائماً بالوزن.", descEn: "Can trigger sudden acute kidney failure even in small amounts." },
  { nameAr: "البصل والثوم والكراث", nameEn: "Onion & Garlic", status: "toxic", descAr: "يدمر خلايا الدم الحمراء مسبباً فقر دم انحلالي خطير نيئاً أو مطبوخاً.", descEn: "Damages red blood cells causing hemolytic anemia raw or cooked." },
  { nameAr: "المُحلي الصناعي (Xylitol)", nameEn: "Xylitol", status: "toxic", descAr: "يرفع الأنسولين فجأة مسبباً هبوطاً قاتلاً للسكر وفشلاً كبدياً.", descEn: "Triggers rapid insulin surge causing fatal hypoglycemia and liver failure." },
  { nameAr: "الأفوكادو", nameEn: "Avocado", status: "toxic", descAr: "يحتوي على Persin وخطر انسداد الأمعاء بالنواة.", descEn: "Contains persin plus severe GI obstruction risk from the pit." },
  { nameAr: "العظام المطبوخة", nameEn: "Cooked Bones", status: "toxic", descAr: "تتشظى لإبر حادة قد تثقب المريء أو الأمعاء.", descEn: "Splinter into sharp fragments that can perforate the GI tract." },
  { nameAr: "الأدوية البشرية (باراسيتامول/أيبوبروفين)", nameEn: "Human Painkillers", status: "toxic", descAr: "سامة قاتلة تسبب قرحة نازفة وفشلاً كلوياً وكبدياً.", descEn: "Lethally toxic, causing GI ulcers, kidney failure, and liver damage." },
  { nameAr: "صدور الدجاج المسلوقة", nameEn: "Boiled Chicken", status: "safe", descAr: "بروتين نقي سهل الهضم مسلوق بالماء فقط دون توابل أو عظام.", descEn: "Lean, digestible protein when boiled plain without seasoning or bones." },
  { nameAr: "اليقطين المسلوق (القرع)", nameEn: "Plain Pumpkin", status: "safe", descAr: "غني بالألياف القابلة للذوبان لدعم الهضم.", descEn: "Rich in soluble fiber supporting healthy digestion." },
  { nameAr: "الجزر", nameEn: "Carrots", status: "safe", descAr: "منخفض السعرات وغني بفيتامين A.", descEn: "Low-calorie crunchy treat packed with beta-carotene / Vitamin A." },
  { nameAr: "التفاح (منزوع البذور)", nameEn: "Seedless Apples", status: "safe", descAr: "أزل القلب والبذور تماماً قبل التقديم.", descEn: "Safe crisp snack once core and seeds are removed." },
  { nameAr: "التوت الأزرق", nameEn: "Blueberries", status: "safe", descAr: "مكافأة تدريب صحية غنية بمضادات الأكسدة.", descEn: "Antioxidant-rich low-calorie training rewards." },
  { nameAr: "الموز", nameEn: "Bananas", status: "caution", descAr: "آمن باعتدال (شريحة صغيرة) لارتفاع السكر.", descEn: "Safe in moderation; high natural sugar content." },
  { nameAr: "زبدة الفول السوداني الطبيعية", nameEn: "Natural Peanut Butter", status: "caution", descAr: "آمنة فقط بعد التحقق من خلوها 100% من Xylitol.", descEn: "Only safe after confirming zero Xylitol / birch sugar." },
  { nameAr: "البطيخ (دون قشر وبذور)", nameEn: "Seedless Watermelon", status: "caution", descAr: "مرطب صيفي بعد إزالة البذور والقشرة الخضراء.", descEn: "Hydrating summer snack once seeds and rind are removed." },
  { nameAr: "الألبان والأجبان", nameEn: "Dairy Products", status: "caution", descAr: "قد تسبب غازات وإسهالاً لعدم تحمل اللاكتوز.", descEn: "May trigger gas or diarrhea due to canine lactose intolerance." }
];
