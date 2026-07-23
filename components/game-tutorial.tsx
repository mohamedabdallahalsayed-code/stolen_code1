"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";

interface CaseTutorialMeta {
  id: string;
  title: string;
  title_en: string;
  estimated_time_minutes: number;
  max_score: number;
  accusations_remaining: number;
}

interface GameTutorialProps {
  language: "ar" | "en";
  onComplete: () => void;
  caseMeta?: CaseTutorialMeta;
}

interface TutorialStep {
  icon: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  visualAr: string;
  visualEn: string;
  accentColor?: string;
}

const STEPS: TutorialStep[] = [
  {
    icon: "🕵️",
    titleAr: "مرحباً في الشفرة المسروقة",
    titleEn: "Welcome to The Stolen Code",
    descAr: "لعبة تحقيق جنائي. سُرقت الشفرة البرمجية لمشروع ذكاء اصطناعي من شركة TechNova في الليلة قبل الإعلان عنها.\n\nأنت المحقق المكلف بحل القضية.\n🎯 الهدف: اكتشف من المتهم وكيف نفّذ الجريمة.",
    descEn: "A criminal investigation game. An AI project's source code was stolen from TechNova on the night before its launch.\n\nYou are the detective in charge.\n🎯 Goal: Find out who did it and how.",
    visualAr: "CASE #001 ─ الشفرة المسروقة\n⏱️ 25 دقيقة  •  🎯 1000 نقطة  •  ⚖️ 3 محاولات",
    visualEn: "CASE #001 ─ The Stolen Code\n⏱️ 25 min  •  🎯 1000 pts  •  ⚖️ 3 attempts",
    accentColor: "#D4944A",
  },
  {
    icon: "🗂",
    titleAr: "الخطوة ١ — ملف القضية",
    titleEn: "Step 1 — Case File",
    descAr: "ابدأ هنا! اقرأ تفاصيل الجريمة والخلفية الكاملة.\n\nعندما تنتهي اضغط زر:\n👇 «ابدأ التحقيق — إلى لوحة الأدلة»\n\n⚠️ اقرأ أولاً ثم اضغط الأزرار!",
    descEn: "Start here! Read the crime details and background.\n\nWhen done, press:\n👇 «Start Investigation — To Evidence Board»\n\n⚠️ Read first, then press buttons!",
    visualAr: "📄 اقرأ الملف\n    ↓\n🔘 اضغط «ابدأ التحقيق»",
    visualEn: "📄 Read the file\n    ↓\n🔘 Press «Start Investigation»",
    accentColor: "#3B82F6",
  },
  {
    icon: "📌",
    titleAr: "الخطوة ٢ — لوحة الأدلة",
    titleEn: "Step 2 — Evidence Board",
    descAr: "هذه أهم شاشة في اللعبة!\n\n١. اضغط دليل في الصندوق السفلي → يُثبَّت على اللوحة\n٢. اضغط «ربط» على دليل → اختر دليلاً آخر\n✅ ربط صحيح = أدلة جديدة تظهر!\n❌ ربط خاطئ = الدليلان يهتزان",
    descEn: "This is the most important screen!\n\n1. Tap a clue in the tray → pins it to the board\n2. Tap 'Connect' on a clue → pick another clue\n✅ Correct link = New clues appear!\n❌ Wrong link = Both clues shake",
    visualAr: "📋 دليل أ  ←  «ربط»  ←  دليل ب\n           ↓\n    🆕 أدلة جديدة!",
    visualEn: "📋 Clue A  ←  «Connect»  ←  Clue B\n           ↓\n    🆕 New evidence!",
    accentColor: "#10B981",
  },
  {
    icon: "📓",
    titleAr: "الخطوة ٣ — دفتر الأدلة",
    titleEn: "Step 3 — Evidence Log",
    descAr: "بعض الأدلة مقفلة 🔒 ولن تظهر مباشرة!\n\nلفتحها:\n• اضغط على الدليل المقفل → اقرأ التلميح\n• مثال: «ابحث في سلة المهملات بالطابق السفلي»\n• اذهب للمكان الصحيح وافتحه!\n\n💡 علقت؟ ارجع لهنا وافتح الأدلة المخفية أولاً",
    descEn: "Some evidence is locked 🔒 and won't appear!\n\nTo unlock:\n• Tap the locked clue → read the hint\n• Example: 'Search the basement trash can'\n• Go to the right location and unlock!\n\n💡 Stuck? Come here and unlock hidden clues first",
    visualAr: "🔒 دليل مقفل\n    ↓ اضغط\n💡 تلميح المكان\n    ↓ اذهب هناك\n🔓 مفتوح!",
    visualEn: "🔒 Locked clue\n    ↓ Tap it\n💡 Location hint\n    ↓ Go there\n🔓 Unlocked!",
    accentColor: "#F59E0B",
  },
  {
    icon: "👤",
    titleAr: "الخطوة ٤ — استجواب المشتبه بهم",
    titleEn: "Step 4 — Interrogation",
    descAr: "لديك ٣ مشتبه بهم للاستجواب.\n\n⚠️ تحذير مهم:\n• كل سؤال يرفع التوتر — لا تكرر!\n• بعض الأسئلة مقفلة 🔒 تتطلب أدلة محددة\n\n🔑 مفتاح النجاح:\nاجمع الأدلة من اللوحة أولاً ← ثم استجوب",
    descEn: "You have 3 suspects to interrogate.\n\n⚠️ Important:\n• Every question raises stress — don't repeat!\n• Some questions are locked 🔒, need specific evidence\n\n🔑 Key to success:\nGather board evidence first ← Then interrogate",
    visualAr: "📌 اجمع أدلة\n    ↓\n👤 استجوب\n    ↓\n📈 توتر يرتفع → اعتراف!",
    visualEn: "📌 Gather evidence\n    ↓\n👤 Interrogate\n    ↓\n📈 Stress rises → Confession!",
    accentColor: "#EF4444",
  },
  {
    icon: "🧩",
    titleAr: "التدفق الصحيح للعبة",
    titleEn: "The Correct Game Flow",
    descAr: "اتبع هذا الترتيب للحصول على أفضل نتيجة:",
    descEn: "Follow this order for the best result:",
    visualAr: "📄 ملف القضية\n  ↓\n📌 لوحة الأدلة (ثبّت وارتبط)\n  ↓\n📓 دفتر الأدلة (افتح المقفول)\n  ↓\n👤 استجواب المشتبه بهم\n  ↓\n⚖️ الاتهام الرسمي\n\n⚠️ لديك 3 محاولات اتهام فقط!",
    visualEn: "📄 Case File\n  ↓\n📌 Evidence Board (pin & connect)\n  ↓\n📓 Evidence Log (unlock hidden)\n  ↓\n👤 Interrogate suspects\n  ↓\n⚖️ Formal Accusation\n\n⚠️ Only 3 accusation attempts!",
    accentColor: "#8B5CF6",
  },
  {
    icon: "💡",
    titleAr: "نصائح مهمة",
    titleEn: "Important Tips",
    descAr: "• ✏️ مفكرة المحقق — دوّن ملاحظاتك في الأسفل\n• ⏱️ راقب المؤقت — الأحمر = الوقت ينفد!\n• ⚙️ إعدادات — صوت، لغة، مظهر\n• 🔄 يمكن إعادة اللعب في أي وقت\n\n🔍 التحقيق يتطلب صبراً ودقة.\nلا تتسرع في الاتهام — فكّر جيداً!",
    descEn: "• ✏️ Detective Pad — write notes at bottom\n• ⏱️ Watch the timer — red means time's up!\n• ⚙️ Settings — audio, language, theme\n• 🔄 You can replay anytime\n\n🔍 Investigation requires patience.\nDon't rush to accuse — think carefully!",
    visualAr: "🏆 حظ سعيد، أيها المحقق!\nالحل في متناول يديك... إذا دققت النظر.",
    visualEn: "🏆 Good luck, Detective!\nThe answer is within reach... if you look closely.",
    accentColor: "#D4944A",
  },
];

export default function GameTutorial({ language, onComplete, caseMeta }: GameTutorialProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [mounted, setMounted] = useState(false);

  const steps = useMemo(() => {
    if (!caseMeta) return STEPS;
    const s = [...STEPS];
    s[0] = {
      ...s[0],
      titleAr: `مرحباً في ${caseMeta.title}`,
      titleEn: `Welcome to ${caseMeta.title_en}`,
      descAr: `لعبة تحقيق جنائي. ${caseMeta.title}.\n\nأنت المحقق المكلف بحل القضية.\n🎯 الهدف: اكتشف من المتهم وكيف نفّذ الجريمة.`,
      descEn: `A criminal investigation game. ${caseMeta.title_en}.\n\nYou are the detective in charge.\n🎯 Goal: Find out who did it and how.`,
      visualAr: `${caseMeta.id.toUpperCase().replace("_", " #")} ─ ${caseMeta.title}\n⏱️ ${caseMeta.estimated_time_minutes} دقيقة  •  🎯 ${caseMeta.max_score} نقطة  •  ⚖️ ${caseMeta.accusations_remaining} محاولات`,
      visualEn: `${caseMeta.id.toUpperCase().replace("_", " #")} ─ ${caseMeta.title_en}\n⏱️ ${caseMeta.estimated_time_minutes} min  •  🎯 ${caseMeta.max_score} pts  •  ⚖️ ${caseMeta.accusations_remaining} attempts`,
    };
    return s;
  }, [caseMeta]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAr = language === "ar";
  const current = steps[step];
  const isLast = step === steps.length - 1;
  const isFirst = step === 0;
  const progress = ((step + 1) / steps.length) * 100;
  const accentColor = current.accentColor || "#D4944A";

  const goNext = useCallback(() => {
    if (isLast) {
      onComplete();
    } else {
      setDirection(1);
      setStep((s) => s + 1);
    }
  }, [isLast, onComplete]);

  const goPrev = useCallback(() => {
    if (!isFirst) {
      setDirection(-1);
      setStep((s) => s - 1);
    }
  }, [isFirst]);

  const skip = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onComplete(); return; }
      if (e.key === "ArrowRight" && !isAr) goNext();
      if (e.key === "ArrowLeft" && !isAr) goPrev();
      if (e.key === "ArrowLeft" && isAr) goNext();
      if (e.key === "ArrowRight" && isAr) goPrev();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onComplete, goNext, goPrev, isAr]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{
        background: "var(--noir-bg, #111310)",
        zIndex: 9999,
        fontFamily: "var(--font-cairo), 'Cairo', 'Noto Sans Arabic', system-ui, sans-serif",
        direction: isAr ? "rtl" : "ltr",
      }}
    >
      {/* ─── Background decorative elements ───────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          style={{
            position: "absolute",
            top: "-20%",
            right: "-10%",
            width: 300,
            height: 300,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${accentColor}08, transparent 70%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-10%",
            left: "-10%",
            width: 250,
            height: 250,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${accentColor}06, transparent 70%)`,
          }}
        />
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            animate={{
              opacity: [0.1, 0.3, 0.1],
              y: [0, -8, 0],
            }}
            transition={{
              duration: 3 + i * 0.2,
              repeat: Infinity,
              delay: i * 0.15,
            }}
            style={{
              position: "absolute",
              width: 2,
              height: 2,
              borderRadius: "50%",
              background: accentColor,
              top: `${(i * 7) % 100}%`,
              left: `${(i * 13) % 100}%`,
              opacity: 0.15,
            }}
          />
        ))}
      </div>
      {/* ─── Top bar ─────────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-between px-5 pt-4 pb-2 flex-shrink-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        {/* Step counter */}
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "var(--noir-text-muted, #6B7280)",
            letterSpacing: "0.08em",
            fontFamily: "monospace",
          }}
        >
          {step + 1} / {steps.length}
        </span>

        {/* Title badge */}
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: accentColor,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            fontFamily: "monospace",
          }}
        >
          {isAr ? "دليل المحقق" : "DETECTIVE GUIDE"}
        </span>

        {/* Skip button */}
        <button
          onClick={skip}
          style={{
            background: "none",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "var(--noir-text-muted, #6B7280)",
            borderRadius: 8,
            padding: "5px 12px",
            fontSize: 11,
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.25)";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--noir-text, #E5E7EB)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.12)";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--noir-text-muted, #6B7280)";
          }}
        >
          {isAr ? "تخطي ✕" : "Skip ✕"}
        </button>
      </div>

      {/* ─── Progress bar ─────────────────────────────────────────────── */}
      <div style={{ height: 3, background: "rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <motion.div
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          style={{
            height: "100%",
            background: `linear-gradient(90deg, ${accentColor}80, ${accentColor})`,
            borderRadius: "0 999px 999px 0",
          }}
        />
      </div>

      {/* ─── Content area ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-4 overflow-y-auto noir-scroll-contain">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 50, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -50, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md flex flex-col items-center text-center"
          >
            {/* Icon circle */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
              style={{
                width: 88,
                height: 88,
                borderRadius: "50%",
                background: `radial-gradient(circle at 35% 35%, ${accentColor}25, ${accentColor}08)`,
                border: `2px solid ${accentColor}40`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 40,
                marginBottom: 20,
                boxShadow: `0 0 30px ${accentColor}15`,
              }}
            >
              {current.icon}
            </motion.div>

            {/* Title */}
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              style={{
                color: "var(--noir-text, #F3F4F6)",
                fontSize: 22,
                fontWeight: 800,
                lineHeight: 1.3,
                marginBottom: 16,
                letterSpacing: isAr ? "0" : "-0.02em",
              }}
            >
              {isAr ? current.titleAr : current.titleEn}
            </motion.h2>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              style={{
                color: "var(--noir-text-secondary, #9CA3AF)",
                fontSize: 14,
                lineHeight: 2,
                whiteSpace: "pre-line",
                marginBottom: 20,
                textAlign: isAr ? "right" : "left",
                width: "100%",
              }}
            >
              {isAr ? current.descAr : current.descEn}
            </motion.p>

            {/* Visual / highlight box */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              style={{
                width: "100%",
                background: `linear-gradient(135deg, ${accentColor}10, ${accentColor}05)`,
                border: `1px solid ${accentColor}30`,
                borderRadius: 14,
                padding: "14px 18px",
              }}
            >
              <p
                style={{
                  fontFamily: "monospace",
                  color: accentColor,
                  fontSize: 13,
                  lineHeight: 2,
                  whiteSpace: "pre-line",
                  textAlign: isAr ? "right" : "left",
                }}
              >
                {isAr ? current.visualAr : current.visualEn}
              </p>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ─── Bottom nav ──────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 px-5 pb-8 pt-3"
        style={{
          background: "linear-gradient(to top, var(--noir-bg, #111310), transparent)",
          borderTop: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-4">
          {steps.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                setDirection(i > step ? 1 : -1);
                setStep(i);
              }}
              aria-label={`الخطوة ${i + 1}`}
              style={{
                width: i === step ? 24 : 7,
                height: 7,
                borderRadius: 999,
                background: i === step
                  ? accentColor
                  : i < step
                    ? `${accentColor}60`
                    : "rgba(255,255,255,0.1)",
                transition: "all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            />
          ))}
        </div>

        {/* Buttons row */}
        <div className="flex items-center gap-3">
          {!isFirst && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={goPrev}
              style={{
                flex: 1,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "var(--noir-text-muted, #9CA3AF)",
                borderRadius: 14,
                padding: "14px 0",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
            >
              {isAr ? "◀ السابق" : "◀ Previous"}
            </motion.button>
          )}

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={goNext}
            style={{
              flex: isFirst ? 1 : 2,
              background: isLast
                ? `linear-gradient(135deg, ${accentColor}, ${accentColor}CC)`
                : `linear-gradient(135deg, ${accentColor}20, ${accentColor}10)`,
              border: `1px solid ${accentColor}${isLast ? "FF" : "50"}`,
              color: isLast ? "#000" : accentColor,
              borderRadius: 14,
              padding: "14px 0",
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              letterSpacing: isAr ? "0" : "0.02em",
              transition: "all 0.2s",
              boxShadow: isLast ? `0 4px 20px ${accentColor}40` : "none",
            }}
          >
            {isLast
              ? isAr ? "🕵️ ابدأ التحقيق!" : "🕵️ Start Investigation!"
              : isAr ? "التالي ▶" : "Next ▶"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
