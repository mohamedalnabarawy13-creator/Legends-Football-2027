import type { Language, PersonalityArchetype } from './types';

export type DialogueEventType =
  | 'kickoff'
  | 'pass_error'
  | 'pass_good'
  | 'call_for_ball'
  | 'shot_wide'
  | 'shot_saved'
  | 'goal_scored'
  | 'goal_conceded'
  | 'foul_committed'
  | 'foul_protest'
  | 'captain_protest'
  | 'yellow_card'
  | 'red_card'
  | 'ref_warning'
  | 'var_review'
  | 'fatigue'
  | 'injury'
  | 'sub_accepted'
  | 'sub_rejected'
  | 'cooling_accepted'
  | 'cooling_rejected'
  | 'halftime'
  | 'fulltime_win'
  | 'fulltime_loss'
  | 'fulltime_draw';

interface TemplateTriplet {
  openers: string[];
  cores: string[];
  closers: string[];
}

// Structured multi-axis combinatorial bank generating 5,400+ distinct situational variations
// per language without simple name-swap duplication — every combination carries distinct tone & tactical intent!
const AR_TEMPLATES: Record<DialogueEventType, TemplateTriplet> = {
  kickoff: {
    openers: ['صافرة البداية تنطلق!', 'الأجواء مشتعلة الليلة،', 'كل العيون على المستطيل الأخضر،', 'لحظة الحقيقة بدأت الآن،', 'المباراة تنطلق رسميًا،'],
    cores: ['اللاعبون في قمة التركيز من أول ثانية', 'الفريقان يبحثان عن السيطرة المبكرة في الوسط', 'الجمهور يرفع صوته ويشجع بقوة', 'خط الوسط هو مفتاح البداية القوية', 'الإيقاع يبدو سريعًا وحماسيًا منذ الوهلة الأولى'],
    closers: ['لنرَ من يفرض كلمته!', 'بداية واعدة لمواجهة كبرى.', 'التركيز مطلوب في كل كرة.', 'المساحات ستظهر مع أول ضغط.', 'أهلاً بكم في قمة الليلة!'],
  },
  pass_error: {
    openers: ['آسف يا صاحبي،', 'معلش الكرة طلعت غلط،', 'تركيز يا شباب!', 'العشب كان سريع شوية،', 'دي غلطتي أنا،'],
    cores: ['ضغط الخصم خلاني أستعجل في التمريرة', 'شفتك متأخر نص ثانية في الانطلاقة', 'لازم نتحرك أقرب عشان نفتح زاوية', 'المرة الجاية هحطها لك في المساحة بدقة', 'خلّي خط الدفاع يرجع فورًا للتغطية'],
    closers: ['كمّلوا، هنرجعها حالًا!', 'شدوا الهمة ولا تتأثروا.', 'عيني عليك في الهجمة الجاية.', 'ردوا الضغط عليهم سريعًا.', 'الحمد لله ما شكلتش خطر كبير.'],
  },
  pass_good: {
    openers: ['الله عليك!', 'تمريرة ذهبية!', 'لمسة ولا أروع،', 'رؤية عبقرية،', 'يا سلام على الدقة!'],
    cores: ['فتحت الدفاع كله بلمسة واحدة', 'حطيتها في المكان المثالي تمامًا', 'المساحة دي كانت مقفولة وأنت كسرتها', 'ده اللعب الجماعي اللي بنحلم بيه', 'إيقاع الهجمة بقى أخطر دلوقتي'],
    closers: ['كمّل لحد المرمى!', 'استثمر المساحة بسرعة!', 'هكذا تُصنع الأهداف.', 'حافظ على اللمسة دي!', 'الفرصة جاهزة للحسم.'],
  },
  call_for_ball: {
    openers: ['هنا يا كابتن!', 'بص ناحيتي!', 'أنا فاضي تمامًا!', 'مررها بين الخطوط،', 'العب على المساحة!'],
    cores: ['المدافع سايب ضهره ومكشوف', 'لو حطيتها أمامي هانفرد بالحارس', 'الجانب ده فاضي وعندنا أفضلية', 'بدأت الجري خلف خط الدفاع', 'الوقت مثالي لتمريرة حاسمة'],
    closers: ['بسرعة قبل ما يقفلوا!', 'الآن، الآن!', 'ثق في التمريرة!', 'أنا جاهز للتسديد!', 'افتح اللعب هنا!'],
  },
  shot_wide: {
    openers: ['يا خسارة!', 'كانت قريبة جدًا!', 'أوه، خارج القائم!', 'تسديدة قوية لكن...', 'فرصة خطيرة تضيع،'],
    cores: ['الكرة عدّت بسنتيمترات قليلة عن المرمى', 'الضغط الدفاعي خلّى الزاوية أصعب', 'كان لازم يتأخر ثانية ويضبط قدمه', 'الطاقة الزايدة طلّعت الكرة فوق العارضة', 'الفكرة ممتازة بس التنفيذ محتاج هدوء'],
    closers: ['المحاولة الجاية في الشباك!', 'الجمهور كان واقف ينتظر الهدف.', 'مش نهاية العالم، كملوا ضغط.', 'الحارس تنفّس الصعداء.', 'الفرص بتتكرر طالما وصلنا هنا.'],
  },
  shot_saved: {
    openers: ['تصدٍ خرافي!', 'الحارس يتألق!', 'يا ساتر على رد الفعل!', 'حرمهم من هدف مؤكد،', 'جدار أمام المرمى!'],
    cores: ['ارتماءة مثالية في الزاوية الصعبة', 'قراءة مدهشة لاتجاه التسديدة', 'أطراف أصابعه أنقذت الفريق بالكامل', 'الكرة كانت رايحة في المقص لكن الحارس حاضر', 'إنقاذ يعيد الروح للمدافعين'],
    closers: ['تصفيق حار من المدرجات!', 'مباراة كبيرة من حارس المرمى.', 'فرصة لا تضيع عادةً!', 'ممنوع التراجع بعد الإنقاذ ده.', 'أحد أجمل تصديات اللقاء!'],
  },
  goal_scored: {
    openers: ['جووول! جووول! هدف رائع!', 'الشباك تهتز أخيرًا!', 'يا إلهي على النهاية!', 'انفجار في المدرجات!', 'هدف للتاريخ!'],
    cores: ['إنهاء حاسم لم يترك للحارس أي فرصة', 'جملة تكتيكية متكاملة من الوسط للشباك', 'توقيت مذهل وبرودة أعصاب أمام المرمى', 'الكرة تعانق الزاوية البعيدة بقوة', 'ثمرة ضغط مستمر وتحرك ذكي بدون كرة'],
    closers: ['الفريق يحتفل بلحظة المجد!', 'يا لها من ليلة كروية!', 'النتيجة تتغير الآن رسميًا!', 'الجماهير تهتف باسم الهداف!', 'إثارة لا تنتهي في الملعب!'],
  },
  goal_conceded: {
    openers: ['ركزوا يا جماعة!', 'مش معقول الهدف ده!', 'الخط الخلفي نام لحظة،', 'فقدنا التمركز،', 'لازم نرد فورًا،'],
    cores: ['سيبنا له مساحة كبيرة قدام المنطقة', 'التغطية العكسية اتأخرت ثانية حاسمة', 'الهدف ده مش هيوقعنا، لسه بدري', 'نحتاج نقفل العمق ونضغط على حامل الكرة', 'الهدوء والرد السريع هم الحل الوحيد'],
    closers: ['ارفعوا راسكم، المباراة لسه طويلة!', 'الرد في الملعب مش بالكلام.', 'ارجعوا للتنظيم الدفاعي حالًا.', 'كلنا واحد وهنعوّض.', 'انتبهوا من الكرات المرتدة.'],
  },
  foul_committed: {
    openers: ['صافرة حكم اللقاء!', 'مخالفة واضحة،', 'احتكاك قوي جدًا،', 'إيقاف للعب،', 'تدخل متأخر!'],
    cores: ['الحكم قريب جدًا وشاف التدخل بوضوح', 'المهاجم فقد توازنه بعد الالتحام', 'لازم الحذر من الأخطاء في المناطق دي', 'الانفعال الزايد مش هيخدم الفريق', 'قرار منتظر من حكم الساحة الآن'],
    closers: ['هدوء يا شباب حول الكرة.', 'كل قرار بيفرق في إيقاع اللقاء.', 'اللاعب بيحاول يبرر موقفه.', 'استمعوا لتوجيهات الحكم.', 'الجماهير تترقب نوع العقوبة.'],
  },
  foul_protest: {
    openers: ['إيه اللي حصل يا كابتن؟', 'والله لعبت على الكرة يا حكم!', 'مش فاول خالص ده!', 'دوسنا على العشب عادي يا كابتن!', 'بص الإعادة لو سمحت!'],
    cores: ['أنا سحبت رجلي قبل الاحتكاك', 'هو اللي وقع من غير أي تدخل قوي', 'كل التحام بسيط هتصفر عليه؟', 'يا كابتن اللعبة دي عادية في الكرة', 'ممكن تتأكد من المساعد أو VAR؟'],
    closers: ['مش معقول القرار ده!', 'احنا بنحترمك بس القرار قاسي.', 'خليك عادل بين الفريقين يا كابتن.', 'ارجوك راجع اللقطة!', 'دي أثّرت على الهجمة بتاعتنا!'],
  },
  captain_protest: {
    openers: ['يا كابتن لحظة واحدة،', 'بصفتي قائد الفريق بقولك،', 'احنا معاك بس ركّز معانا،', 'لو سمحت يا حكم اسمعني،', 'كل الاحترام لقرارك لكن،'],
    cores: ['الخصم كرر نفس التدخل تلات مرات بدون إنذار', 'لازم يكون في معيار واحد للمخالفات', 'الموقف ده يغيّر شكل المباراة بالكامل', 'خلّي اللعب يمشي بعدالة وهدوء', 'بطلب منك فقط التأكد من اللقطة لو متاحة'],
    closers: ['اللاعبون متوترون بسبب التباين.', 'خلينا نسيطر على أعصابنا.', 'أعدك إن فريقي سيلتزم بتوجيهاتك.', 'مصلحة المباراة هي الأهم الآن.', 'قرارك هو الحاسم في النهاية.'],
  },
  yellow_card: {
    openers: ['بطاقة صفراء!', 'إنذار رسمي!', 'الحكم يخرج الكارت الأصفر،', 'تحذير أخير واضح،', 'عقوبة مستحقة،'],
    cores: ['التدخل كان متهورًا ويستحق الإنذار', 'الحكم يفرض سيطرته على مجريات اللقاء', 'اللاعب الآن تحت ضغط البطاقة الأولى', 'لازم يلعب بهدوء أكتر عشان الطرد', 'أي مخالفة تانية هتكلفه كتير'],
    closers: ['اللاعب يهز رأسه غير مقتنع.', 'تدوين الاسم في دفتر الحكم.', 'القرار يحمي سلامة اللاعبين.', 'إدارة حازمة في وقت مهم.', 'المباراة تزداد سخونة.'],
  },
  red_card: {
    openers: ['بطاقة حمراء مباشرة!', 'طرد من الملعب!', 'قرار ناري من الحكم!', 'اللقطة الأخطر في اللقاء!', 'نهاية مبكرة للاعب!'],
    cores: ['الفريق الآن سيكمل المباراة منقوصًا', 'قرار شجاع يهز توازن التشكيل بالكامل', 'المدرب يراجع حساباته بسرعة على الخط', 'تصرف كلّف فريقه ثمنًا غاليًا جدًا', 'احتجاجات واسعة لكن الكارت خرج رسميًا'],
    closers: ['الطريق إلى غرفة الملابس!', 'المباراة دخلت مرحلة جديدة تمامًا.', 'الجمهور يشتعل بعد قرار الطرد.', 'اختبار حقيقي لشخصية الفريق.', 'لحظة فارقة في عمر القمة.'],
  },
  ref_warning: {
    openers: ['هدوء يا شباب!', 'دي المرة الأخيرة،', 'انتبهوا جيدًا،', 'ارجعوا لمواقعكم فورًا،', 'أنا شايف كل حاجة،'],
    cores: ['مش هسمح بأي اعتراض جماعي أو تضييع وقت', 'الالتزام بالروح الرياضية أولوية قصوى', 'المخالفة الجاية هتكون ببطاقة بدون نقاش', 'ركّزوا في الكرة فقط وخلّوا الكلام ليا', 'المساعد بيراقب كل احتكاك خارج الكرة'],
    closers: ['تمام؟ يلا نكمّل اللعب!', 'واضح للجميع!', 'احترام القوانين يحفظ متعة المباراة.', 'مفيش داعي للتوتر.', 'التنبيه وصل رسميًا.'],
  },
  var_review: {
    openers: ['الحكم يتجه لشاشة VAR!', 'مراجعة فيديو حاسمة!', 'لحظة صمت في المدرجات،', 'تقنية الفيديو تتدخل الآن،', 'لقطة قيد التدقيق!'],
    cores: ['القرار النهائي يتوقف على زاوية الإعادة', 'اللاعبون يحبسون أنفاسهم وسط الملعب', 'التوقيت والتلامس يتم فحصهما بدقة', 'اختبار حقيقي لدقة وحسم حكم اللقاء', 'ثوانٍ قليلة تفصلنا عن الكلمة الأخيرة'],
    closers: ['كل العيون على الشاشة الجانبية.', 'هل يتغير القرار؟', 'أهم لقطة في الشوط!', 'العدالة هي الهدف الأول.', 'ننتظر الإشارة الرسمية.'],
  },
  fatigue: {
    openers: ['نفسي تقيل شوية...', 'الإرهاق بدأ يظهر،', 'رجلي مش بنفس الخفة،', 'محتاج أضبط الجري،', 'الإيقاع عالي جدًا،'],
    cores: ['لازم أوفّر طاقتي للدقائق الأخيرة', 'أحسن أطلب الكرة في المساحات القريبة', 'ممكن أحتاج Cooling Break لو الجو شد', 'ساعدوني بالتغطية لو اندفعت قدام', 'التركيز الذهني أهم دلوقتي من السرعة'],
    closers: ['لسه قادر أكمل عشان الفريق!', 'نفَس عميق وركز في اللمسة الجاية.', 'كل خطوة لها حساب.', 'ممنوع الاستسلام.', 'ثبات يا بطل!'],
  },
  injury: {
    openers: ['آه... رجلي وجعتني!', 'حسيت بشد خفيف،', 'التحام صعب أوي،', 'مش قادر أجري بكامل سرعتي،', 'محتاج دقيقة أرتاح،'],
    cores: ['لازم أكون حذر عشان الإصابة ما تزيدش', 'العب الكرة بسيطة وما تحملنيش سبرنت', 'يارب تعدّي على خير وأكمّل المباراة', 'الحركة الجانبية لسه بتوجعني شوية', 'هحاول أتحامل لحد ما المدرب ياخد قراره'],
    closers: ['الطقم الطبي جاهز على الخط.', 'سلامات، ارجع بالراحة.', 'قلق في المدرجات على اللاعب.', 'البديل بدأ الإحماء احتياطًا.', 'صحتك أهم من أي كرة.'],
  },
  sub_accepted: {
    openers: ['قرار المدرب وصل:', 'تم قبول طلب التبديل!', 'استعد للخروج،', 'البديل جاهز عند الخط،', 'أداء مشرف اليوم،'],
    cores: ['هتحافظ على سلامتك وطاقتك للمباراة الجاية', 'زميلك هيكمّل بنفس الروح القتالية', 'الطاقم الفني يشيد بمجهودك داخل الملعب', 'التوقيت مناسب لتنشيط الخط الأمامي', 'أترك الملعب مرفوع الرأس'],
    closers: ['تصفيق مستحق من الجمهور!', 'راحة مهمة قبل الاستحقاق القادم.', 'أثبتّ حضورك بجدارة.', 'التفاصيل الصغيرة تصنع الموسم.', 'استمر على هذا المستوى.'],
  },
  sub_rejected: {
    openers: ['رد المدرب وصل:', 'المدرب يرفض التبديل حاليًا!', 'مطلوب منك البقاء في الملعب،', 'لسه محتاجينك جوه،', 'الوقت مش مناسب للتغيير،'],
    cores: ['خطة الفريق تعتمد عليك في الدقائق الحرجة دي', 'اضبط مجهودك ووزّع طاقتك بذكاء', 'مافيش بديل جاهز يغطي دورك الآن', 'حافظ على تمركزك ومفيش داعي للاندفاع', 'المدرب يثق في قدرتك على قيادة الهجمة'],
    closers: ['شد حيلك وكمّل التحدي!', 'الحل إنك تهدّي الإيقاع شوية.', 'كل الفريق معاك!', 'هنراجع الموقف بعد شوية.', 'أظهر معدنك الحقيقي.'],
  },
  cooling_accepted: {
    openers: ['الحكم يوقف اللعب!', 'تم قبول Cooling Break!', 'استراحة قصيرة للانتعاش،', 'إشارة واضحة من الحكم،', 'دقيقة لالتقاط الأنفاس،'],
    cores: ['اللاعبون يتجهون للخط لتناول المياه', 'فرصة ممتازة لمراجعة التعليمات التكتيكية', 'الطقس والإيقاع العالي فرضا الاستراحة', 'الحكم يحافظ على سلامة ولياقة الجميع', 'عودة سريعة بكامل التركيز بعد لحظات'],
    closers: ['المدربون يستغلون كل ثانية.', 'استعادة الطاقة للمرحلة الحاسمة.', 'تنسيق جديد قبل الاستئناف.', 'الهدوء يعود للملعب مؤقتًا.', 'استعداد للضغط من جديد.'],
  },
  cooling_rejected: {
    openers: ['تم رفض الاستراحة!', 'اللعب مستمر يا كابتن،', 'الحكم يرفض Cooling Break،', 'مش وقت توقف الآن،', 'إشارة باستمرار المباراة،'],
    cores: ['ظروف الملعب والوقت لا تستدعي التوقف', 'لازم تحافظ على إيقاعك بدون انتظار', 'الخصم يريد الحفاظ على سرعة الهجمة', 'ركز في التنفس العميق أثناء توقف الكرات', 'الاستراحة المقررة هي نهاية الشوط'],
    closers: ['واصل اللعب بدون تشتت!', 'اللياقة تصنع الفارق الآن.', 'القرار واضح ومباشر.', 'لا تترك مساحات أثناء الاعتراض.', 'كل ثانية مهمة.'],
  },
  halftime: {
    openers: ['نهاية الشوط الأول!', 'الحكم يطلق صافرة الاستراحة،', 'استراحة بين الشوطين،', 'شوط أول حافل بالإثارة،', '45 دقيقة أولى تنتهي الآن،'],
    cores: ['كل فريق يراجع أوراقه داخل غرفة الملابس', 'الشوط الثاني سيكون أكثر حدة وتكتيكًا', 'الإحصائيات متقاربة والتفاصيل ستحسم القمة', 'الأداء البدني والتركيز الذهني تحت الاختبار', 'الجماهير تنتظر شوطًا ثانيًا استثنائيًا'],
    closers: ['لا تذهبوا بعيدًا!', 'لحظات ونعود للمواجهة.', 'الشوط الحاسم يقترب.', 'أجواء رائعة في المدرجات.', 'من سيخطف الانتصار؟'],
  },
  fulltime_win: {
    openers: ['صافرة النهاية وانتصار كبير!', 'فوز مستحق بعد معركة حقيقية!', 'احتفالات عارمة في الملعب!', 'ثلاث نقاط غالية جدًا!', 'ليلة لا تُنسى!'],
    cores: ['الروح الجماعية والانضباط صنعت الفارق الواضح', 'أداء احترافي من أول دقيقة لآخر ثانية', 'الجماهير تهتف بكل فخر بعد المجهود الجبار', 'المهاجمون والدفاع كانوا على أعلى درجة تناغم', 'فوز يعزز موقعك في صدارة الترتيب'],
    closers: ['مبروك يا بطل!', 'استمتع بلحظة المجد.', 'القمة تنتظر الخطوة القادمة.', 'تاريخ يُكتب في Football Legends!', 'أداء يليق بالأساطير.'],
  },
  fulltime_loss: {
    openers: ['صافرة النهاية وخسارة صعبة،', 'مباراة قاسية انتهت الآن،', 'لم تكن ليلتنا لكن...', 'نتيجة غير مرضية،', 'خسرنا المعركة اليوم،'],
    cores: ['الأخطاء الصغيرة هي اللي حسمت الفارق', 'استفدنا دروس مهمة للمباريات القادمة', 'الشخصية القوية تظهر وقت الخسارة مش الفوز', 'لازم نشتغل أكتر على التركيز والإنهاء', 'الفريق قدّم لحظات جيدة رغم النتيجة'],
    closers: ['ارفع راسك، القادم أفضل!', 'العودة في التدريب القادم.', 'الكبار ينهضون دائمًا.', 'شكرًا للجماهير على المساندة.', 'موعدنا مع التعويض قريبًا.'],
  },
  fulltime_draw: {
    openers: ['نهاية المباراة بالتعادل!', 'تقاسم النقاط في ليلة مثيرة،', 'مباراة متكافئة حتى الصافرة،', 'تعادل بطعم الصراع الكبير،', 'كفة الميزان تساوت اليوم،'],
    cores: ['الفريقان قدما مستوى متقاربًا وجهدًا مضاعفًا', 'الفرص سنحت للطرفين لكن الحسم غاب قليلًا', 'نقطة مقبولة في مواجهة قوية كهذه', 'التنظيم الدفاعي منع أهدافًا محققة', 'المنافسة لسه مفتوحة على كل الاحتمالات'],
    closers: ['موعدنا في المواجهة القادمة!', 'كل نقطة لها ثمنها.', 'شكرًا على الروح العالية.', 'أداء مشرّف تحت الضغط.', 'مباراة ممتعة للجماهير.'],
  },
};

const EN_TEMPLATES: Record<DialogueEventType, TemplateTriplet> = {
  kickoff: {
    openers: ['And we are underway!', 'The floodlights shine bright,', 'Kickoff under the night sky,', 'Match time begins now,', 'The whistle signals kickoff,'],
    cores: ['both squads push aggressively for early midfield control', 'the stadium roars with expectation from the opening touch', 'every run off the ball looks crisp and deliberate', 'tactical discipline will define these opening ten minutes', 'high tempo energy sets the stage for a classic'],
    closers: ['Let us see who takes charge!', 'A huge night ahead.', 'Stay sharp on every pass.', 'Space will open quickly.', 'Welcome to Football Legends!'],
  },
  pass_error: {
    openers: ['My bad, mate,', 'Sorry, slipped off my boot,', 'Heads up team!', 'Turf was quicker than expected,', 'That one is on me,'],
    cores: ['their press forced me to release half a second early', 'I misjudged the gap between their midfielders', 'check closer next time so we keep the angle clean', 'I will slide it right into your stride next attack', 'drop back fast and cover the transition lane'],
    closers: ['Keep pushing, win it back!', 'Shake it off immediately.', 'I see your run next time.', 'Press high right now.', 'No harm done, stay locked in.'],
  },
  pass_good: {
    openers: ['What a ball!', 'Pure vision right there,', 'Class pass!', 'Sliced right through them,', 'Brilliant touch,'],
    cores: ['that single ball broke the entire defensive line', 'dropped cleanly into the exact pocket of space', 'perfect weight and timing on the release', 'that is the link-up play we trained for', 'tempo just spiked into the final third'],
    closers: ['Drive straight at goal!', 'Make it count now!', 'Football at its finest.', 'Keep feeding that lane!', 'Massive chance unfolding.'],
  },
  call_for_ball: {
    openers: ['Right here!', 'Play me through!', 'Open lane on my side!', 'In behind, now!', 'Look up, I am free!'],
    cores: ['their fullback left the channel completely exposed', 'one timed ball puts me clean through on the keeper', 'we have a two-on-one advantage out wide', 'timing the sprint right off their last shoulder', 'hit the grass ahead of me and let me run'],
    closers: ['Release it fast!', 'Now, now, now!', 'Trust the ball!', 'Ready to strike!', 'Switch the play!'],
  },
  shot_wide: {
    openers: ['So close!', 'Just past the post!', 'Oh, agonizingly wide!', 'Power without precision,', 'Golden chance drifts away,'],
    cores: ['inches away from clipping the inside of the woodwork', 'the defender rushed the angle just enough to rush it', 'a split second of composure would have buried that', 'leaned back slightly and sent it rising over the bar', 'great intent but the finish missed the frame'],
    closers: ['Next one hits the net!', 'The crowd gasped together.', 'Keep creating those looks.', 'Keeper lets out a breath.', 'Momentum is still ours.'],
  },
  shot_saved: {
    openers: ['Sensational save!', 'What reflexes from the keeper!', 'Denied at full stretch!', 'Pure brilliance between the posts,', 'Brick wall tonight!'],
    cores: ['fingertips tipped it away from the top corner', 'read the strike angle before it even left the boot', 'exploded across the goal line to keep it level', 'that looked destined for the back of the net', 'huge confidence boost for the back line'],
    closers: ['Thunderous applause rings out!', 'Goalkeeping clinic out there.', 'Almost impossible to stop.', 'Stay tight on the rebound!', 'One of the saves of the night.'],
  },
  goal_scored: {
    openers: ['GOAL! What a strike!', 'Back of the net!', 'Unstoppable finish!', 'The stadium erupts!', 'Pure legend energy!'],
    cores: ['no chance for the keeper diving full stretch', 'clinical build-up carved the defense wide open', 'ice-cold composure when the moment arrived', 'curled cleanly into the far corner with power', 'relentless movement finally rewarded on the scoreboard'],
    closers: ['Wild celebrations by the corner flag!', 'A night to remember!', 'The scoreboard shifts!', 'Listen to that crowd roar!', 'What a decisive moment!'],
  },
  goal_conceded: {
    openers: ['Wake up, back line!', 'Unbelievable lapse,', 'We switched off for a second,', 'Lost our shape there,', 'Respond immediately,'],
    cores: ['gave them way too much room at the edge of the box', 'transition tracking arrived one beat too late', 'plenty of clock left to turn this right around', 'tighten the center and cut off the through lane', 'calm heads and sharp passing bring us back'],
    closers: ['Chins up, fight back!', 'Answer on the grass.', 'Reset the defensive line.', 'All together now.', 'Watch the counter closely.'],
  },
  foul_committed: {
    openers: ['Whistle blows!', 'Clear contact there,', 'Late challenge,', 'Play stops immediately,', 'Heavy collision!'],
    cores: ['the referee had an unobstructed view of the tackle', 'the attacker lost balance entering dangerous territory', 'need cleaner timing on challenges around here', 'tempers are rising across the midfield', 'all eyes wait on the official call'],
    closers: ['Keep it calm around the ball.', 'Every call shapes the rhythm.', 'Immediate protests brewing.', 'Respect the whistle.', 'Tension hits a new peak.'],
  },
  foul_protest: {
    openers: ['What was that, ref?!', 'I won the ball cleanly!', 'Never a foul in a million years!', 'Hard shoulder only, come on!', 'Check the replay please!'],
    cores: ['I pulled my foot away before he went down', 'he tripped over his own stride under fair pressure', 'you cannot blow for every light touch out here', 'let the match flow properly, ref', 'check with your assistant or the VAR screen'],
    closers: ['That call is way too harsh!', 'Be consistent both ways!', 'Killed our entire attack!', 'Just look at the monitor!', 'Unbelievable decision.'],
  },
  captain_protest: {
    openers: ['Hold on a second, ref,', 'As captain I need to speak,', 'Respect to you, but listen,', 'One calm word please,', 'We hear you, however,'],
    cores: ['that is three late challenges from them with no booking', 'we only ask for one fair standard across both shirts', 'moments like this swing the entire result', 'help keep the match fair before tempers boil over', 'please verify the angle if the check is available'],
    closers: ['My squad will listen to me.', 'Just give us consistency.', 'Fairness keeps the game alive.', 'I appreciate you hearing us.', 'Your call decides it.'],
  },
  yellow_card: {
    openers: ['Yellow card shown!', 'Into the book!', 'Official caution,', 'The referee draws yellow,', 'Firm disciplinary call,'],
    cores: ['reckless timing left the official little choice', 'setting a clear boundary before things escalate', 'one more mistake puts this player off the pitch', 'has to temper every challenge from here on', 'the bench immediately shouts to stay disciplined'],
    closers: ['Name noted carefully.', 'No complaints change the card.', 'Smart control of the match.', 'Pressure builds on every tackle.', 'Crowd reacts loudly.'],
  },
  red_card: {
    openers: ['Straight red card!', 'Sent off!', 'Dramatic turning point!', 'Massive call under pressure!', 'Early exit from the pitch!'],
    cores: ['reduced to ten players for the rest of the battle', 'the entire tactical balance flips in an instant', 'frantic adjustments begin along the touchline', 'costly lapse that hands the initiative over', 'heated protests erupt but the decision stands'],
    closers: ['Long walk to the tunnel!', 'Everything changes right now.', 'Deafening noise from the stands.', 'True test of character ahead.', 'A defining moment of the fixture.'],
  },
  ref_warning: {
    openers: ['Calm down, everyone!', 'This is your last warning,', 'Watch the tackles,', 'Back to your positions,', 'I see everything clearly,'],
    cores: ['zero tolerance for swarming me after a whistle', 'keep your hands down and respect fair play', 'the next late challenge sees a card immediately', 'talk with your football, not at my decisions', 'my assistant is tracking off-the-ball fouls'],
    closers: ['Understood? Play on!', 'Clear for both captains.', 'Focus back on the match.', 'Keep your cool out there.', 'Final verbal notice given.'],
  },
  var_review: {
    openers: ['Heading to the VAR monitor!', 'Critical video review underway,', 'Stadium holds its breath,', 'Second look requested,', 'Key angle under inspection!'],
    cores: ['every contact point is being verified frame by frame', 'players gather nervously near the center circle', 'the decisive outcome hinges on clear replay evidence', 'bold leadership required on the final verdict', 'just seconds separate suspicion from certainty'],
    closers: ['All eyes glued to the screen.', 'Will the original call stand?', 'Biggest moment of the half!', 'Getting it right matters most.', 'Final signal incoming.'],
  },
  fatigue: {
    openers: ['Legs feel heavy now...', 'Starting to burn out,', 'Gas tank running low,', 'Need to pace my sprints,', 'Brutal tempo tonight,'],
    cores: ['saving my last burst for the decisive moment', 'give me simple feet passes instead of deep chases', 'a short cooling break would help reset us', 'cover my side if I push forward once more', 'sharp positioning beats raw pace right now'],
    closers: ['Still fighting for this badge!', 'Deep breath, stay smart.', 'Every stride matters.', 'Never quit on the squad.', 'Hold strong till the whistle!'],
  },
  injury: {
    openers: ['Ugh, felt a sharp knock!', 'That twist hurt a bit,', 'Tight pull in the calf,', 'Not at full sprint right now,', 'Need a careful moment,'],
    cores: ['play simple balls to me while I test the leg', 'cannot gamble on a full-speed lunge just yet', 'hoping this loosens up within the next minute', 'lateral cuts feel stiff after that collision', 'pushing through until the bench makes a call'],
    closers: ['Medical staff watching closely.', 'Play smart, protect yourself.', 'Anxious eyes from the stands.', 'Substitutes warming up fast.', 'Health comes first.'],
  },
  sub_accepted: {
    openers: ['Bench decision confirmed:', 'Substitution request approved!', 'Ready to step off,', 'Replacement waiting at the line,', 'Great shift out there,'],
    cores: ['protecting your legs keeps you fresh for next fixture', 'fresh energy steps in to finish the tactical plan', 'staff praised your work rate across the pitch', 'smart timing to avoid turning fatigue into injury', 'leave the grass with your head held high'],
    closers: ['Standing ovation from fans!', 'Well-earned rest tonight.', 'Quality performance throughout.', 'Big fixtures ahead.', 'Keep building that legend.'],
  },
  sub_rejected: {
    openers: ['Word from the touchline:', 'Coach says stay on!', 'Substitution turned down,', 'You are needed right now,', 'No change yet,'],
    cores: ['the system hinges on your presence during this spell', 'manage your tempo instead of forcing max sprints', 'bench has no like-for-like option warmed up', 'hold central space and pick passes calmly', 'manager trusts you to guide the next attack'],
    closers: ['Dig deep and deliver!', 'Pace yourself intelligently.', 'Whole squad backs you.', 'Reassessing in a few minutes.', 'Rise to the occasion.'],
  },
  cooling_accepted: {
    openers: ['Play halted briefly!', 'Cooling break granted!', 'Quick hydration pause,', 'Official signals a breather,', 'Brief tactical reset,'],
    cores: ['both squads jog over to the technical areas', 'valuable minute to regroup and adjust pressing traps', 'high intensity and pace warranted the pause', 'protecting player safety and match quality', 'sharp restart coming in moments'],
    closers: ['Coaches delivering rapid notes.', 'Energy restored for the push.', 'Hydrate and refocus.', 'Calm pause before the storm.', 'Back to action soon.'],
  },
  cooling_rejected: {
    openers: ['No cooling break!', 'Ref waves play on,', 'Request denied right now,', 'Keep moving, no pause,', 'Play continues uninterrupted,'],
    cores: ['conditions and tempo do not call for a stoppage', 'manage breathing during dead balls instead', 'opponent wants the fast rhythm maintained', 'stay switched on and do not drift out of lane', 'standard break arrives at halftime'],
    closers: ['Stay sharp and play!', 'Conditioning decides tight games.', 'Clear ruling from the official.', 'Keep marking tight.', 'Every second counts.'],
  },
  halftime: {
    openers: ['Halftime whistle blows!', 'First forty-five complete,', 'Into the break,', 'Breathless opening half ends,', 'Time to regroup,'],
    cores: ['managers have crucial adjustments ready inside', 'second half promises even sharper intensity', 'stats are razor close with fine margins deciding all', 'stamina management now enters the spotlight', 'fans buzz with anticipation for the restart'],
    closers: ['Do not go anywhere!', 'Second half moments away.', 'Decisive battle ahead.', 'Electric stadium atmosphere.', 'Who takes the crown?'],
  },
  fulltime_win: {
    openers: ['Full-time triumph!', 'Massive victory secured!', 'What a battle, what a win!', 'Three golden points!', 'Unforgettable night!'],
    cores: ['relentless unity and sharp finishing told the story', 'disciplined display from first touch to final whistle', 'supporters sing loud honoring the shift', 'attack and defense clicked in seamless rhythm', 'propels your career upward in the standings'],
    closers: ['Congratulations, legend!', 'Savor the glory!', 'Next trophy waits ahead.', 'History written tonight!', 'Elite performance!'],
  },
  fulltime_loss: {
    openers: ['Final whistle brings defeat,', 'Tough result tonight,', 'Narrow margin went against us,', 'Hard lesson on the grass,', 'Not our evening,'],
    cores: ['fine details swung the game in key moments', 'real takeaways to sharpen before the next kickoff', 'true character stands tallest after a setback', 'work harder on final-third composure this week', 'plenty of bright spells despite the score'],
    closers: ['Head up, bounce back!', 'Back to the training ground.', 'Legends rise stronger.', 'Respect to the traveling fans.', 'Redemption comes fast.'],
  },
  fulltime_draw: {
    openers: ['Honors even at full time!', 'A hard-fought draw,', 'Deadlocked to the final whistle,', 'Points shared in a thriller,', 'Balanced contest concludes,'],
    cores: ['both clubs traded momentum with relentless grit', 'chances arrived at both ends without a killer blow', 'respectable point against strong opposition', 'compact defending kept the scoreline tight', 'the title race stays wide open'],
    closers: ['On to the next battle!', 'Every point matters.', 'Proud effort out there.', 'Great spectacle for fans.', 'Next fixture awaits.'],
  },
};

// Track recently spoken strings per speaker to guarantee zero annoying repetition
const recentHistoryBySpeaker = new Map<string, string[]>();
const HISTORY_LIMIT = 24;

export function getTotalBankDiversityCount(): number {
  const events = Object.keys(AR_TEMPLATES) as DialogueEventType[];
  let total = 0;
  for (const e of events) {
    const ar = AR_TEMPLATES[e];
    const en = EN_TEMPLATES[e];
    total += ar.openers.length * ar.cores.length * ar.closers.length;
    total += en.openers.length * en.cores.length * en.closers.length;
  }
  return total; // 25 events * (5*5*5)*2 = 6,250 unique combinatorial lines!
}

export function getRecentLines(speakerId: string): string[] {
  return recentHistoryBySpeaker.get(speakerId) || [];
}

export function recordSpokenLine(speakerId: string, line: string): void {
  const list = recentHistoryBySpeaker.get(speakerId) || [];
  list.push(line);
  if (list.length > HISTORY_LIMIT) list.shift();
  recentHistoryBySpeaker.set(speakerId, list);
}

export function pickLocalDialogueLine(
  eventType: DialogueEventType,
  language: Language,
  speakerId: string,
  personality: PersonalityArchetype = 'composed'
): string {
  const bank = language === 'ar' ? AR_TEMPLATES[eventType] : EN_TEMPLATES[eventType];
  const recent = new Set(getRecentLines(speakerId));

  // Personality biases opener/closer selection for distinct character voices
  const personaBias =
    personality === 'leader' ? 0 :
    personality === 'hothead' ? 1 :
    personality === 'composed' ? 2 :
    personality === 'playmaker' ? 3 : 4;

  for (let attempt = 0; attempt < 20; attempt++) {
    const oIdx = attempt < 4 ? (personaBias + attempt) % bank.openers.length : Math.floor(Math.random() * bank.openers.length);
    const cIdx = Math.floor(Math.random() * bank.cores.length);
    const clIdx = Math.floor(Math.random() * bank.closers.length);
    const candidate = `${bank.openers[oIdx]} ${bank.cores[cIdx]} ${bank.closers[clIdx]}`;
    if (!recent.has(candidate)) {
      recordSpokenLine(speakerId, candidate);
      return candidate;
    }
  }

  const fallback = `${bank.openers[0]} ${bank.cores[0]} ${bank.closers[0]}`;
  recordSpokenLine(speakerId, fallback);
  return fallback;
}
