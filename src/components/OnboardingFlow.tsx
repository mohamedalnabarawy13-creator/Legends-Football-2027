import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Globe, Shield, UserCheck } from 'lucide-react';
import { BrandCrest } from './BrandCrest';
import type { Language } from '../game/types';

interface LanguageScreenProps {
  selected: Language;
  onSelect: (lang: Language) => void;
}

export const LanguageScreen: React.FC<LanguageScreenProps> = ({ selected, onSelect }) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#040812] text-white flex flex-col items-center justify-center safe-pad overflow-hidden">
      <img
        src="/src/assets/images/hero_stadium_night_1798712645676.jpg"
        alt="Stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,34,74,0.75)_0%,#040812_85%)]" />

      <div className="relative z-10 flex flex-col items-center max-w-xl w-full animate-fl-fade">
        <BrandCrest size={56} />
        <div className="mt-5 flex items-center gap-2 text-[#63c5ff] text-sm font-semibold">
          <Globe className="w-4 h-4" />
          <span>اختر اللغة / Choose Language</span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 w-full">
          <button
            onClick={() => onSelect('ar')}
            className={`p-5 rounded-2xl border-2 transition cursor-pointer flex flex-col items-center gap-2 ${
              selected === 'ar'
                ? 'bg-[#0e2a5c]/90 border-[#f4c430] shadow-[0_0_25px_rgba(244,196,48,0.28)]'
                : 'bg-[#071226]/85 border-white/15 hover:border-[#38bdf8]'
            }`}
          >
            <span className="text-3xl font-extrabold text-white">العربية</span>
            <span className="text-xs text-[#94a3b8]">واجهة RTL وتعليق عربي طبيعي</span>
          </button>

          <button
            onClick={() => onSelect('en')}
            className={`p-5 rounded-2xl border-2 transition cursor-pointer flex flex-col items-center gap-2 ${
              selected === 'en'
                ? 'bg-[#0e2a5c]/90 border-[#f4c430] shadow-[0_0_25px_rgba(244,196,48,0.28)]'
                : 'bg-[#071226]/85 border-white/15 hover:border-[#38bdf8]'
            }`}
          >
            <span className="text-3xl font-display font-extrabold tracking-wide text-white">English</span>
            <span className="text-xs text-[#94a3b8]">LTR UI & natural English audio</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface NameScreenProps {
  language: Language;
  initialName: string;
  onConfirm: (name: string) => void;
  onBack: () => void;
}

export const NameScreen: React.FC<NameScreenProps> = ({ language, initialName, onConfirm, onBack }) => {
  const isAr = language === 'ar';
  const [name, setName] = useState(initialName || (isAr ? 'محمود' : 'Mahmoud'));
  const valid = name.trim().length >= 2;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 bg-[#040812] text-white flex flex-col items-center justify-center safe-pad overflow-hidden"
    >
      <img
        src="/src/assets/images/hero_stadium_night_1798712645676.jpg"
        alt="Stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-28 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040812]/80 via-[#071530]/80 to-[#040812]/95" />

      <div className="relative z-10 w-full max-w-md fl-panel rounded-2xl p-6 animate-fl-fade">
        <div className="flex items-center justify-between mb-4">
          <BrandCrest size={34} showWordmark={false} />
          <span className="text-xs font-semibold text-[#63c5ff]">
            {isAr ? 'بطاقة اللاعب' : 'Player Identity'}
          </span>
        </div>

        <h2 className="text-2xl font-extrabold text-white">
          {isAr ? 'اكتب اسمك في الملعب' : 'Enter Your Pitch Name'}
        </h2>
        <p className="mt-1 text-xs text-[#94a3b8]">
          {isAr
            ? 'سيظهر اسمك على القميص وفي الملف الشخصي وحوارات اللاعبين والتعليق الصوتي.'
            : 'Displayed on your jersey back, profile, live commentary, and player dialogues.'}
        </p>

        <input
          type="text"
          maxLength={18}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={isAr ? 'مثال: محمود' : 'e.g. Alex'}
          className="mt-4 w-full px-4 py-3 rounded-xl bg-[#040a18] border-2 border-[#22a7ff]/50 focus:border-[#f4c430] outline-none text-white text-lg font-bold text-center tracking-wide"
        />

        <div className="mt-5 flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold cursor-pointer flex items-center gap-1"
          >
            {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </button>
          <button
            onClick={() => valid && onConfirm(name.trim())}
            disabled={!valid}
            className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#1b72e8] to-[#22a7ff] text-white font-bold text-sm fl-gold-ring flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <UserCheck className="w-4 h-4" />
            <span>{isAr ? 'متابعة' : 'Continue'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface TermsScreenProps {
  language: Language;
  onAccept: () => void;
}

export const TermsScreen: React.FC<TermsScreenProps> = ({ language, onAccept }) => {
  const isAr = language === 'ar';
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 bg-[#040812] text-white flex items-center justify-center safe-pad overflow-hidden"
    >
      <img
        src="/src/assets/images/hero_stadium_night_1798712645676.jpg"
        alt="Stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none"
      />
      <div className="relative z-10 w-full max-w-2xl fl-panel rounded-2xl p-5 flex flex-col max-h-[88vh] animate-fl-fade">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <Shield className="w-6 h-6 text-[#38bdf8]" />
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {isAr ? 'شروط الاستخدام والخصوصية' : 'Terms of Use & Privacy Policy'}
            </h2>
            <p className="text-xs text-[#94a3b8]">
              {isAr ? 'هوية أصلية وآمنة — بدون طلب أذونات غير ضرورية' : 'Original, safe experience — no unnecessary permissions'}
            </p>
          </div>
        </div>

        <div className="mt-3 overflow-y-auto fl-scroll text-xs text-[#cbd5e1] space-y-2.5 leading-relaxed pr-1">
          <p>
            {isAr
              ? '1. حفظ البيانات المحلي: تُحفظ إعداداتك واسمك وتقدمك في مهنتي اللاعب والحكم وحالة الحزم المنزلَة محليًا على جهازك فقط.'
              : '1. Local Persistence: Your name, settings, Player & Referee career progress, and verified data pack records are stored locally on your device.'}
          </p>
          <p>
            {isAr
              ? '2. الذكاء الاصطناعي والصوت: يتم توليد الحوارات والتعليق السياقي عبر خادم اللعبة الآمن دون تخزين محادثاتك أو طلب مفاتيح API منك. لن يُطلب إذن الميكروفون إلا إذا اخترت ميزة صوتية مستقبلية.'
              : '2. AI & Voices: Contextual match dialogue and commentary are generated via the secure server proxy without storing personal conversations or exposing keys. Microphone permission is never requested upfront.'}
          </p>
          <p>
            {isAr
              ? '3. الأصول والترخيص: جميع الأندية والشخصيات والأطقم والشعارات في Football Legends أصلية وغير تابعة لأي نادٍ أو اتحاد حقيقي.'
              : '3. Original Assets: All clubs, characters, kits, and emblems in Football Legends are 100% original and unaffiliated with any real club or federation.'}
          </p>

          {expanded && (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-[11px] text-[#94a3b8]">
              <p>
                {isAr
                  ? 'تفاصيل إضافية: يعمل نموذج gemini-helium (Gemini Flash السريع) للحوار والتعليق، بينما يعمل gemini-3.8-flash-tts لتوليد الصوت الطبيعي عند توفر الاتصال، مع قاعدة حوار محلية تتجاوز 6,000 صياغة عند انقطاع الإنترنت.'
                  : 'Additional Details: gemini-helium (fast Gemini Flash) powers live contextual dialogue and commentary, while gemini-3.8-flash-tts powers natural voice synthesis online, backed by a 6,000+ offline local bank.'}
              </p>
              <p>
                {isAr
                  ? 'يمكنك تعديل اللغة ومستوى كل قناة صوتية وجودة الرسوميات وإعادة الدليل التعليمي في أي وقت من قائمة الإعدادات.'
                  : 'You can change language, independent audio channels, graphics quality, and replay tutorials anytime inside Settings.'}
              </p>
            </div>
          )}

          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-[#38bdf8] hover:text-[#63c5ff] font-bold underline cursor-pointer"
          >
            {expanded ? (isAr ? 'إخفاء التفاصيل' : 'Hide Details') : isAr ? 'عرض التفاصيل الكاملة' : 'Read Full Details'}
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <button
            onClick={onAccept}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1b72e8] to-[#22a7ff] text-white font-bold text-sm fl-gold-ring cursor-pointer"
          >
            {isAr ? 'موافق والمتابعة إلى الدليل التعليمي' : 'Accept & Start Interactive Tutorial'}
          </button>
        </div>
      </div>
    </div>
  );
};
