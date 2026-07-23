"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import casesFile from "@/lib/cases.json";
import { type CasesFile, type CaseData } from "@/lib/game-types";
import { getCaseProgress, isCaseUnlocked, clearAllProgress, type CaseProgress } from "@/lib/case-state-manager";
import { useSettings } from "@/app/context/SettingsContext";
import GameTutorial from "@/components/game-tutorial";

const CASE_ACCENTS: Record<string, { primary: string; glow: string; bg: string; dark: string }> = {
  case_001: { primary: "#D4944A", glow: "rgba(212,148,74,0.35)", bg: "rgba(212,148,74,0.06)", dark: "rgba(212,148,74,0.12)" },
  case_002: { primary: "#4A90D9", glow: "rgba(74,144,217,0.35)", bg: "rgba(74,144,217,0.06)", dark: "rgba(74,144,217,0.12)" },
  case_003: { primary: "#9B59B6", glow: "rgba(155,89,182,0.35)", bg: "rgba(155,89,182,0.06)", dark: "rgba(155,89,182,0.12)" },
  case_004: { primary: "#E74C3C", glow: "rgba(231,76,60,0.35)",  bg: "rgba(231,76,60,0.06)",  dark: "rgba(231,76,60,0.12)"  },
};

const DEFAULT_ACCENT = CASE_ACCENTS["case_001"];

const DIFFICULTY_LABELS_AR = ["سهل", "متوسط", "صعب", "خبير"];
const DIFFICULTY_LABELS_EN = ["Easy", "Medium", "Hard", "Expert"];

const CASE_LOCATIONS_AR: Record<string, string> = {
  case_001: "مختبر TechNova • دبي",
  case_002: "مكتب المحاماة • بيروت",
  case_003: "القصر الكبير • الإسكندرية",
  case_004: "بورصة العملات • أبوظبي",
};

const CASE_LOCATIONS_EN: Record<string, string> = {
  case_001: "TechNova Lab • Dubai",
  case_002: "Law Firm HQ • Beirut",
  case_003: "Grand Manor • Alexandria",
  case_004: "Crypto Exchange • Abu Dhabi",
};

const CASE_SUBTITLES_EN: Record<string, string> = {
  case_001: "Tech lab. Dark night. A drugged scientist.",
  case_002: "Ancient museum. Locked room. A deceived curator.",
  case_003: "Royal opera. Dim lights. A soprano falls on stage.",
  case_004: "Luxury yacht. Power outage. A billionaire vanishes at sea.",
};

// ─── Cinematic Overlays ──────────────────────────────────────────────────────
function FilmGrain() {
  return <div className="film-grain" aria-hidden="true" />;
}

function ScanLines() {
  return <div className="scan-lines" aria-hidden="true" />;
}

// ─── Dust motes ──────────────────────────────────────────────────────────────
function DustMotes() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]" aria-hidden="true">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="dust-mote"
          style={{
            left: `${10 + (i * 12) % 80}%`,
            top: `${60 + (i * 7) % 35}%`,
            animationDelay: `${i * 1.2}s`,
            animationDuration: `${6 + (i % 3) * 3}s`,
            width: `${1.5 + (i % 2)}px`,
            height: `${1.5 + (i % 2)}px`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Cinematic Background ────────────────────────────────────────────────────
function CinematicBg() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Scanning line */}
      <motion.div
        animate={{ top: ["-10%", "110%"] }}
        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
        style={{
          position: "absolute", left: "10%", right: "10%", height: 1.5,
          background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.06), transparent)",
          filter: "blur(1px)",
        }}
      />
      {/* Floating evidence particles */}
      {["🔍", "📸", "🔬", "📜", "💻", "📀", "🔑", "📝", "🧪", "🗝️", "📎"].map((emoji, i) => (
        <motion.div
          key={i}
          style={{ position: "absolute", fontSize: 9 + (i % 4) * 3, opacity: 0.06, left: `${(i * 7 + 3) % 100}%` }}
          animate={{
            y: [-30 - i * 20, -120 - i * 40],
            x: [0, (i % 2 === 0 ? 1 : -1) * (8 + i * 4)],
            opacity: [0, 0.1, 0.06, 0],
            rotate: [0, 360],
          }}
          transition={{ duration: 10 + (i % 5) * 4, repeat: Infinity, delay: i * 0.6, ease: "linear" }}
        >
          {emoji}
        </motion.div>
      ))}

      {/* Floating polaroid evidence squares */}
      {Array.from({ length: 5 }).map((_, i) => (
        <motion.div
          key={`polaroid-${i}`}
          style={{
            position: "absolute",
            width: 28 + (i % 3) * 12,
            height: 28 + (i % 3) * 12,
            borderRadius: 2,
            background: "rgba(212,148,74,0.02)",
            border: "1px solid rgba(212,148,74,0.04)",
            left: `${(i * 18 + 4) % 92}%`,
            top: `${20 + (i * 11) % 60}%`,
            transform: `rotate(${(i % 3 - 1) * 8}deg)`,
          }}
          animate={{
            y: [0, -8 - i * 3, 0],
            rotate: [(i % 3 - 1) * 8, (i % 3 - 1) * 8 + 4, (i % 3 - 1) * 8],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.8 }}
        >
          <div style={{
            position: "absolute", bottom: 3, left: "50%", transform: "translateX(-50%)",
            width: "60%", height: 1.5, background: "rgba(212,148,74,0.08)", borderRadius: 999,
          }} />
        </motion.div>
      ))}
    </div>
  );
}

function VignetteOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none z-[1]" aria-hidden="true">
      {/* Warm top glow */}
      <motion.div
        animate={{ opacity: [0.12, 0.25, 0.12] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute", top: 0, left: 0, right: 0, height: "60%",
          background: "linear-gradient(180deg, rgba(212,148,74,0.07) 0%, transparent 100%)",
        }}
      />
      {/* Central dramatic glow */}
      <motion.div
        animate={{ opacity: [0.15, 0.4, 0.15], scale: [1, 1.05, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute", top: "3%", left: "50%", transform: "translateX(-50%)",
          width: 700, height: 450,
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(212,148,74,0.08) 0%, transparent 70%)",
          filter: "blur(70px)",
        }}
      />
      {/* Venetian blind shadows */}
      <div className="venetian-shadow" />
      {/* Vignette */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.85) 100%)",
      }} />
      {/* Grid texture */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)",
        backgroundSize: "50px 50px",
        opacity: 0.25,
      }} />
    </div>
  );
}

// ─── Typewriter ───────────────────────────────────────────────────────────────
function useTypewriter(text: string, speed = 25) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    setDisplayed("");
    if (!text) return;
    let idx = 0;
    const interval = setInterval(() => {
      idx++;
      setDisplayed(text.slice(0, idx));
      if (idx >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);
  return displayed;
}

// ─── Case Card ────────────────────────────────────────────────────────────────
interface CaseCardProps {
  caseData: CaseData;
  index: number;
  isUnlocked: boolean;
  onSelect: (id: string) => void;
  language: "ar" | "en";
}

function CaseCard({ caseData, index, isUnlocked, onSelect, language }: CaseCardProps) {
  const accent = CASE_ACCENTS[caseData.id] ?? DEFAULT_ACCENT;
  const isAr = language === "ar";
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState<CaseProgress>({
    isCompleted: false, stars: 0, finalScore: 0, completedAt: null,
  });
  const [progressReady, setProgressReady] = useState(false);

  useEffect(() => {
    setProgress(getCaseProgress(caseData.id));
    setProgressReady(true);
  }, [caseData.id]);

  const evidenceCount = caseData.evidence?.length ?? 0;

  const statusBadge = (() => {
    if (!isUnlocked) return { label: isAr ? "مقفل" : "LOCKED", color: "rgba(107,114,128,0.8)", icon: "🔒" };
    if (progressReady && progress.isCompleted) return { label: isAr ? "مكتملة" : "SOLVED", color: "rgba(34,197,94,0.8)", icon: "✓" };
    return { label: isAr ? "متاحة" : "ACTIVE", color: accent.primary, icon: "◉" };
  })();

  const location = isAr
    ? (CASE_LOCATIONS_AR[caseData.id] ?? "")
    : (CASE_LOCATIONS_EN[caseData.id] ?? "");

  const diffScore = caseData.meta.difficulty_score ?? 1;

  // Enters from alternating sides for dramatic effect
  const enterX = index % 2 === 0 ? -60 : 60;

  return (
    <motion.button
      initial={{ opacity: 0, x: enterX, y: 30, rotate: index % 2 === 0 ? -2 : 2 }}
      animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.13,
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={isUnlocked ? { y: -10, scale: 1.025, rotate: 0 } : {}}
      whileTap={isUnlocked ? { scale: 0.96 } : {}}
      onClick={() => isUnlocked && onSelect(caseData.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      disabled={!isUnlocked}
      className="w-full text-left rounded-2xl relative overflow-hidden"
      style={{
        background: isUnlocked
          ? `linear-gradient(145deg, ${accent.bg}, rgba(0,0,0,0.35))`
          : "rgba(255,255,255,0.012)",
        border: `1px solid ${isUnlocked ? accent.primary + "35" : "rgba(255,255,255,0.03)"}`,
        cursor: isUnlocked ? "pointer" : "not-allowed",
        opacity: isUnlocked ? 1 : 0.3,
        textAlign: isAr ? "right" : "left",
        boxShadow: isUnlocked
          ? isHovered
            ? `0 16px 56px ${accent.glow}, inset 0 0 80px ${accent.bg}`
            : `0 4px 20px ${accent.glow.replace("0.35", "0.1")}`
          : "none",
        transition: "box-shadow 0.4s ease",
      }}
      dir={isAr ? "rtl" : "ltr"}
      aria-label={`${isAr ? caseData.meta.title : caseData.meta.title_en} — ${statusBadge.label}`}
    >
      {/* Red thumbtack pin */}
      {isUnlocked && (
        <motion.div
          animate={isHovered ? { scale: 1.15 } : { scale: 1 }}
          transition={{ duration: 0.2 }}
          className="absolute rounded-full z-10"
          style={{
            width: 10, height: 10,
            background: "radial-gradient(circle at 35% 35%, #ef4444, #b91c1c)",
            boxShadow: "0 1px 3px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.15)",
            top: 12,
            [isAr ? "right" : "left"]: 12,
          }}
        >
          <div style={{
            position: "absolute", top: -4, left: "50%", transform: "translateX(-50%)",
            width: 1.5, height: 6,
            background: "linear-gradient(to bottom, #6B7280, transparent)",
            borderRadius: 999,
          }} />
        </motion.div>
      )}

      {/* Glow border on hover */}
      {isUnlocked && isHovered && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            boxShadow: `inset 0 0 50px ${accent.glow.replace("0.35", "0.05")}`,
          }}
        />
      )}

      {/* Case number watermark */}
      <motion.div
        animate={isHovered ? { opacity: 0.04, scale: 1 } : { opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.4 }}
        className="absolute font-mono font-black pointer-events-none select-none"
        style={{
          fontSize: 120, color: accent.primary,
          [isAr ? "left" : "right"]: -10, bottom: -20, lineHeight: 1,
        }}
      >
        {String(caseData.meta.sort_order ?? index + 1).padStart(2, "0")}
      </motion.div>

      {/* Top folder tab accent */}
      <div
        className="absolute top-0 rounded-t-2xl"
        style={{
          [isAr ? "right" : "left"]: 20,
          [isAr ? "left" : "right"]: "auto",
          width: "45%",
          height: 3,
          background: isUnlocked
            ? `linear-gradient(90deg, ${accent.primary}, ${accent.primary}33, transparent)`
            : "rgba(255,255,255,0.03)",
        }}
      />

      <div className="p-5 pt-6">
        {/* Row 1: case ID + status */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex flex-col gap-1.5">
            <motion.div
              animate={isHovered ? { x: isAr ? -4 : 4 } : {}}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2"
            >
              <span
                className="font-mono font-bold rounded px-2 py-0.5"
                style={{
                  background: `${accent.primary}12`,
                  color: accent.primary,
                  fontSize: 9,
                  letterSpacing: "0.1em",
                  border: `1px solid ${accent.primary}25`,
                }}
              >
                {isAr ? "ملف" : "FILE"} #{String(caseData.meta.sort_order ?? index + 1).padStart(2, "0")}
              </span>
              {progressReady && progress.stars > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  style={{ color: "#fbbf24", fontSize: 10 }}
                >
                  {"★".repeat(progress.stars)}
                </motion.span>
              )}
            </motion.div>

            <h2 className="font-bold leading-tight" style={{ color: "#F3F4F6", fontSize: 17 }}>
              {isAr ? caseData.meta.title : (caseData.meta.title_en || caseData.meta.title)}
            </h2>

            <motion.p
              animate={isHovered ? { opacity: 1 } : { opacity: 0.6 }}
              className="line-clamp-2"
              style={{ color: accent.primary, fontSize: 11.5, lineHeight: 1.5 }}
            >
              {isAr ? caseData.meta.subtitle : (CASE_SUBTITLES_EN[caseData.id] ?? caseData.meta.subtitle)}
            </motion.p>
          </div>

          {/* Status badge */}
          <motion.div
            animate={isHovered && isUnlocked ? { scale: 1.06 } : {}}
            className="flex-shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5"
            style={{
              background: `${statusBadge.color}12`,
              border: `1px solid ${statusBadge.color}35`,
              color: statusBadge.color,
            }}
          >
            <span style={{ fontSize: 10 }}>{statusBadge.icon}</span>
            <span className="font-mono font-bold" style={{ fontSize: 8.5, letterSpacing: "0.06em" }}>
              {statusBadge.label}
            </span>
          </motion.div>
        </div>

        {/* Row 2: location */}
        <div className="flex items-center gap-1.5 mb-4">
          <span style={{ fontSize: 12 }}>📍</span>
          <span className="font-mono" style={{ color: "rgba(156,163,175,0.7)", fontSize: 10.5, letterSpacing: "0.04em" }}>
            {location}
          </span>
        </div>

        {/* Row 3: meta grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg p-2.5" style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.03)" }}>
            <span style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.08em" }}>
              {isAr ? "الصعوبة" : "DIFFICULTY"}
            </span>
            <div className="flex items-center gap-1 mt-1.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="rounded-full"
                  animate={isHovered && i < diffScore ? { scale: [1, 1.4, 1] } : {}}
                  transition={{ duration: 0.3, delay: i * 0.06 }}
                  style={{
                    width: 5, height: 5,
                    background: i < diffScore ? accent.primary : "rgba(255,255,255,0.06)",
                  }}
                />
              ))}
            </div>
          </div>
          <div className="rounded-lg p-2.5" style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.03)" }}>
            <span style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.08em" }}>
              {isAr ? "الوقت" : "DURATION"}
            </span>
            <div className="flex items-center gap-1 mt-1.5">
              <span style={{ fontSize: 11 }}>⏱</span>
              <span className="font-mono font-bold" style={{ color: "#D1D5DB", fontSize: 11 }}>
                {caseData.meta.estimated_time_minutes} {isAr ? "د" : "min"}
              </span>
            </div>
          </div>
          <div className="rounded-lg p-2.5" style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.03)" }}>
            <span style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.08em" }}>
              {isAr ? "الأدلة" : "CLUES"}
            </span>
            <div className="flex items-center gap-1 mt-1.5">
              <span style={{ fontSize: 11 }}>📎</span>
              <span className="font-mono font-bold" style={{ color: "#D1D5DB", fontSize: 11 }}>
                {evidenceCount}
              </span>
            </div>
          </div>
        </div>

        {/* Progress bar (if completed) */}
        {progressReady && progress.isCompleted && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="mt-3 rounded-full overflow-hidden"
            style={{ transformOrigin: isAr ? "right" : "left", height: 2, background: "rgba(255,255,255,0.04)" }}
          >
            <div style={{ width: "100%", height: "100%", background: "#22c55e" }} />
          </motion.div>
        )}
      </div>

      {/* Hover accent border bottom */}
      {isUnlocked && (
        <motion.div
          animate={isHovered ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 0.3 }}
          className="absolute bottom-0 left-0 right-0 h-[1.5px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent.primary}, transparent)`,
            transformOrigin: isAr ? "right" : "left",
          }}
        />
      )}
    </motion.button>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
interface CaseSelectScreenProps {
  onCaseSelect: (caseId: string) => void;
}

export default function CaseSelectScreen({ onCaseSelect }: CaseSelectScreenProps) {
  const { currentLanguage, playClick, t } = useSettings();
  const isAr = currentLanguage === "ar";

  const cases = useMemo(
    () => (casesFile as unknown as CasesFile)?.cases ?? [],
    []
  );
  const allIds = useMemo(() => cases.map((c) => c.id), [cases]);

  const [totalStars, setTotalStars] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);

  const subtitleText = isAr
    ? `${cases.length} قضايا غامضة تنتظر محققاً شجاعاً لكشفها`
    : `${cases.length} mysterious cases await a brave detective`;

  const typedSubtitle = useTypewriter(subtitleText, 20);

  useEffect(() => {
    const stars = allIds.reduce((acc, id) => acc + getCaseProgress(id).stars, 0);
    setTotalStars(stars);
  }, [allIds]);

  const handleSelect = useCallback((caseId: string) => {
    playClick();
    onCaseSelect(caseId);
  }, [playClick, onCaseSelect]);

  const handleResetAll = useCallback(() => {
    clearAllProgress();
    setShowResetConfirm(false);
    setTotalStars(0);
    setResetKey((k) => k + 1);
  }, []);

  return (
    <div
      className="h-[100dvh] w-full flex flex-col overflow-x-hidden overflow-y-auto noir-scroll-contain relative select-none"
      style={{
        background: "var(--noir-bg, #0D0D0D)",
        fontFamily: "var(--font-cairo), 'Cairo', 'Noto Sans Arabic', system-ui, sans-serif",
      }}
    >
      {/* Cinematic overlays */}
      <FilmGrain />
      <ScanLines />
      <CinematicBg />
      <DustMotes />
      <VignetteOverlay />
      <div className="desk-lamp-glow" />

      <div className="relative z-[2] flex flex-col max-w-lg mx-auto w-full min-h-screen px-4">
        {/* ── Dramatic Header ── */}
        <motion.header
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="pt-14 pb-5 text-center"
        >
          {/* Logo with cinematic presence */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7"
          >
            <div className="flex items-center justify-center gap-4">
              {/* Icon with pulsing ring */}
              <motion.div
                animate={{ rotate: [0, -2, 2, -1, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                style={{
                  width: 96, height: 96,
                  borderRadius: 26,
                  background: "linear-gradient(145deg, rgba(212,148,74,0.18), rgba(212,148,74,0.03))",
                  border: "2px solid rgba(212,148,74,0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  boxShadow: "0 0 60px rgba(212,148,74,0.2), 0 0 120px rgba(212,148,74,0.08), inset 0 0 30px rgba(212,148,74,0.04)",
                  position: "relative",
                }}
              >
                {/* Outer ring glow */}
                <motion.div
                  animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.6, 0.3] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    position: "absolute", inset: -6,
                    borderRadius: 30,
                    border: "1.5px solid rgba(212,148,74,0.15)",
                    pointerEvents: "none",
                  }}
                />
                <img
                  src="/ايقونه%20اللعبه.jpg"
                  alt="Unveiled Truth"
                  onLoad={() => setLogoLoaded(true)}
                  style={{
                    width: "100%", height: "100%",
                    objectFit: "cover", borderRadius: 24,
                    opacity: logoLoaded ? 1 : 0,
                    transition: "opacity 0.5s ease",
                  }}
                />
                {/* Shimmer */}
                <motion.div
                  animate={{ x: ["-120%", "120%"] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                  style={{
                    position: "absolute", inset: 0,
                    background: "linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.05) 50%, transparent 80%)",
                    pointerEvents: "none",
                  }}
                />
              </motion.div>

              {/* Tutorial button with ring */}
              <motion.div className="relative">
                <motion.div
                  animate={{ scale: [1, 1.05, 1], opacity: [0.3, 0.5, 0.3] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    position: "absolute", inset: -4,
                    borderRadius: 18,
                    border: "1px solid rgba(212,148,74,0.2)",
                    pointerEvents: "none",
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.12, rotate: -8 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={() => { playClick(); setShowTutorial(true); }}
                  style={{
                    width: 52, height: 52,
                    borderRadius: 16,
                    background: "linear-gradient(145deg, rgba(212,148,74,0.1), rgba(212,148,74,0.02))",
                    border: "1.5px solid rgba(212,148,74,0.28)",
                    fontSize: 24,
                    cursor: "pointer",
                    color: "#D4944A",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 20px rgba(212,148,74,0.12)",
                    transition: "all 0.2s ease",
                  }}
                  aria-label={isAr ? "الدليل التعليمي" : "Tutorial"}
                >
                  📖
                </motion.button>
              </motion.div>
            </div>
          </motion.div>

          {/* Divider with dramatic text */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="flex items-center justify-center gap-3 mb-3"
            style={{ transformOrigin: "center" }}
          >
            <div style={{ height: 1, flex: 1, maxWidth: 80, background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.25))" }} />
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="font-mono font-bold tracking-[0.35em]"
              style={{ color: "#D4944A", fontSize: 9 }}
            >
              {isAr ? "كشف الحقيقة" : "UNVEILED TRUTH"}
            </motion.span>
            <div style={{ height: 1, flex: 1, maxWidth: 80, background: "linear-gradient(270deg, transparent, rgba(212,148,74,0.25))" }} />
          </motion.div>

          {/* Main title with dramatic typography */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
          >
            <h1
              className="font-bold"
              style={{
                color: "#F3F4F6",
                fontSize: 28,
                lineHeight: 1.2,
                textShadow: "0 2px 20px rgba(0,0,0,0.5)",
              }}
            >
              {isAr ? "اختر قضيتك" : "Choose Your Case"}
            </h1>
          </motion.div>

          {/* Typewriter subtitle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            style={{ height: 22, marginTop: 6 }}
          >
            <span style={{ color: "#6B7280", fontSize: 12.5 }}>
              {typedSubtitle}
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.6, repeat: Infinity }}
                style={{ color: "#D4944A" }}
              >▌</motion.span>
            </span>
          </motion.div>

          {/* Detective rank */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            {totalStars > 0 ? (
              <motion.div
                whileHover={{ scale: 1.03 }}
                className="inline-flex items-center gap-2 mt-4 rounded-full px-4 py-1.5"
                style={{
                  background: "rgba(212,148,74,0.05)",
                  border: "1px solid rgba(212,148,74,0.18)",
                  cursor: "default",
                }}
              >
                <motion.span
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  style={{ color: "#fbbf24", fontSize: 12, letterSpacing: "0.05em" }}
                >
                  {"★".repeat(Math.min(totalStars, 12))}
                </motion.span>
                <span style={{ color: "#9CA3AF", fontSize: 10 }}>
                  {totalStars} {isAr ? "نجمة" : "stars"}
                </span>
              </motion.div>
            ) : (
              <span style={{ color: "#2A2A2A", fontSize: 10, marginTop: 12, display: "inline-block", letterSpacing: "0.06em" }}>
                {isAr ? "ابدأ تحقيقك الأول" : "Begin your first investigation"}
              </span>
            )}
          </motion.div>

          {/* Decorative divider */}
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ delay: 0.65, duration: 0.5 }}
            className="mx-auto mt-5"
            style={{
              width: 120, height: 1.5, borderRadius: 999,
              background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.25), transparent)",
            }}
          />
        </motion.header>

        {/* ── Case Cards ── */}
        <main className="flex-1 pb-8 space-y-4">
          {cases.map((c, idx) => (
            <CaseCard
              key={`${c.id}-${resetKey}`}
              caseData={c}
              index={idx}
              isUnlocked={isCaseUnlocked(c.id, allIds)}
              onSelect={handleSelect}
              language={currentLanguage}
            />
          ))}

          {cases.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16 px-6 rounded-2xl"
              style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)" }}
            >
              <p style={{ fontSize: 48, marginBottom: 12 }}>🗂</p>
              <p style={{ color: "#6B7280", fontSize: 14 }}>{isAr ? "لا توجد قضايا متاحة" : "No cases available"}</p>
            </motion.div>
          )}
        </main>

        {/* ── Footer ── */}
        <footer className="pb-8 text-center">
          <AnimatePresence mode="wait">
            {showResetConfirm ? (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl p-4"
                style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.2)" }}
              >
                <p style={{ color: "#fca5a5", fontSize: 12.5, marginBottom: 14 }}>
                  {isAr ? "⚠️ هل أنت متأكد؟ كل التقدم سيُحذف!" : "⚠️ Are you sure? All progress will be lost!"}
                </p>
                <div className="flex gap-3 justify-center">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={handleResetAll}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold"
                    style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.4)", color: "#fca5a5", cursor: "pointer" }}
                  >
                    {isAr ? "نعم، احذف الكل" : "Yes, Reset All"}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setShowResetConfirm(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#9CA3AF", cursor: "pointer" }}
                  >
                    {isAr ? "إلغاء" : "Cancel"}
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="reset-btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                whileHover={{ scale: 1.05, color: "#ef4444" }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { playClick(); setShowResetConfirm(true); }}
                className="text-xs font-mono transition-colors"
                style={{ color: "#333", cursor: "pointer", background: "none", border: "none" }}
              >
                {isAr ? "إعادة ضبط التقدم" : "Reset All Progress"}
              </motion.button>
            )}
          </AnimatePresence>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="font-mono mt-4"
            style={{ color: "#1A1A1A", fontSize: 8.5, letterSpacing: "0.12em" }}
          >
            UNVEILED TRUTH v1.2.0
          </motion.p>
        </footer>

        {/* ── Tutorial ── */}
        <AnimatePresence>
          {showTutorial && (
            <GameTutorial
              language={currentLanguage}
              caseMeta={cases.length > 0 ? {
                id: cases[0].id,
                title: cases[0].meta.title,
                title_en: cases[0].meta.title_en,
                estimated_time_minutes: cases[0].meta.estimated_time_minutes,
                max_score: cases[0].meta.max_score,
                accusations_remaining: cases[0]?.player_state_defaults?.accusations_remaining ?? 3,
              } : undefined}
              onComplete={() => setShowTutorial(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
