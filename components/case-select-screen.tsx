"use client";

import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import casesFile from "@/lib/cases.json";
import { type CasesFile, type CaseData } from "@/lib/game-types";
import { getCaseProgress, isCaseUnlocked, clearAllProgress, type CaseProgress } from "@/lib/case-state-manager";
import { useSettings } from "@/app/context/SettingsContext";
import GameTutorial from "@/components/game-tutorial";

// ─── Per-case accent palette ──────────────────────────────────────────────────
const CASE_ACCENTS: Record<string, {
  primary: string; glow: string; bg: string; dark: string; rgb: string;
}> = {
  case_001: { primary: "#D4944A", glow: "rgba(212,148,74,0.38)", bg: "rgba(212,148,74,0.055)", dark: "rgba(212,148,74,0.10)", rgb: "212,148,74" },
  case_002: { primary: "#2ABAC8", glow: "rgba(42,186,200,0.38)",  bg: "rgba(42,186,200,0.055)",  dark: "rgba(42,186,200,0.10)",  rgb: "42,186,200" },
  case_003: { primary: "#A855C8", glow: "rgba(168,85,200,0.38)",  bg: "rgba(168,85,200,0.055)",  dark: "rgba(168,85,200,0.10)",  rgb: "168,85,200" },
  case_004: { primary: "#E0304C", glow: "rgba(224,48,76,0.38)",   bg: "rgba(224,48,76,0.055)",   dark: "rgba(224,48,76,0.10)",   rgb: "224,48,76" },
};
const DEFAULT_ACCENT = CASE_ACCENTS["case_001"];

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

// ─── Atmospheric background elements ─────────────────────────────────────────
function AtmosphericBg({ activeAccent }: { activeAccent: string }) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Deep void base + subtle grid */}
      <div className="absolute inset-0 void-grid" style={{ opacity: 0.5 }} />

      {/* Venetian blind shafts */}
      <div className="absolute inset-0 venetian-shadow" />

      {/* Central atmospheric glow — responds to hovered case */}
      <motion.div
        animate={{ opacity: [0.35, 0.60, 0.35] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          top: "-5%", left: "50%", transform: "translateX(-50%)",
          width: "140%", height: "70%",
          background: `radial-gradient(ellipse 55% 45% at 50% 0%, ${activeAccent}08 0%, transparent 65%)`,
          filter: "blur(40px)",
          transition: "background 0.8s ease",
        }}
      />

      {/* Orbiting neon fragments */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          animate={{ y: [0, -20 - i * 8, 0], x: [0, (i % 2 === 0 ? 1 : -1) * 6, 0], opacity: [0.08, 0.18, 0.08] }}
          transition={{ duration: 7 + i * 1.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.9 }}
          style={{
            position: "absolute",
            width: 1.5, height: 1.5,
            borderRadius: "50%",
            background: activeAccent,
            left: `${12 + i * 15}%`,
            top: `${25 + (i * 11) % 55}%`,
          }}
        />
      ))}

      {/* Diagonal scanlines — film noir effect */}
      <div className="absolute inset-0" style={{
        background: "repeating-linear-gradient(-55deg, transparent 0px, transparent 18px, rgba(0,0,0,0.022) 18px, rgba(0,0,0,0.022) 19px)",
        opacity: 0.6,
      }} />

      {/* Vignette */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.82) 100%)",
      }} />
    </div>
  );
}

// ─── Dust motes ───────────────────────────────────────────────────────────────
function DustMotes() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]" aria-hidden="true">
      {[...Array(9)].map((_, i) => (
        <div
          key={i}
          className="dust-mote"
          style={{
            left: `${8 + (i * 11) % 82}%`,
            top: `${55 + (i * 7) % 40}%`,
            "--dur": `${7 + (i % 4) * 2.5}s`,
            animationDelay: `${i * 1.1}s`,
            width: `${1.5 + (i % 2) * 0.5}px`,
            height: `${1.5 + (i % 2) * 0.5}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ─── Typewriter hook ──────────────────────────────────────────────────────────
function useTypewriter(text: string, speed = 22) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    setDisplayed("");
    if (!text) return;
    let idx = 0;
    const iv = setInterval(() => {
      idx++;
      setDisplayed(text.slice(0, idx));
      if (idx >= text.length) clearInterval(iv);
    }, speed);
    return () => clearInterval(iv);
  }, [text, speed]);
  return displayed;
}

// ─── Floating particles for solved cases ─────────────────────────────────────
function SolvedParticles({ color }: { color: string }) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          animate={{ y: [0, -18, 0], opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 3 + i * 0.7, repeat: Infinity, delay: i * 0.5, ease: "easeInOut" }}
          style={{
            position: "absolute",
            width: 2, height: 2,
            borderRadius: "50%",
            background: color,
            left: `${20 + i * 15}%`,
            bottom: `${8 + i * 5}%`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Case Card ────────────────────────────────────────────────────────────────
interface CaseCardProps {
  caseData: CaseData;
  index: number;
  isUnlocked: boolean;
  onSelect: (id: string) => void;
  language: "ar" | "en";
  onHover: (accent: string) => void;
}

function CaseCard({ caseData, index, isUnlocked, onSelect, language, onHover }: CaseCardProps) {
  const accent = CASE_ACCENTS[caseData.id] ?? DEFAULT_ACCENT;
  const isAr = language === "ar";
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState<CaseProgress>({ isCompleted: false, stars: 0, finalScore: 0, completedAt: null });
  const [progressReady, setProgressReady] = useState(false);

  // Tilt effect
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const rotateX = useTransform(mouseY, [0, 1], [3, -3]);
  const rotateY = useTransform(mouseX, [0, 1], [-4, 4]);
  const cardRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setProgress(getCaseProgress(caseData.id));
    setProgressReady(true);
  }, [caseData.id]);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!cardRef.current || !isUnlocked) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    setIsHovered(false);
  };

  const evidenceCount = caseData.evidence?.length ?? 0;
  const diffScore = caseData.meta.difficulty_score ?? 1;
  const location = isAr ? (CASE_LOCATIONS_AR[caseData.id] ?? "") : (CASE_LOCATIONS_EN[caseData.id] ?? "");

  const statusBadge = (() => {
    if (!isUnlocked) return { label: isAr ? "مقفل" : "LOCKED", color: "rgba(107,104,96,0.75)", icon: "🔒" };
    if (progressReady && progress.isCompleted) return { label: isAr ? "محلولة" : "SOLVED", color: "rgba(36,184,92,0.85)", icon: "✓" };
    return { label: isAr ? "نشطة" : "ACTIVE", color: accent.primary, icon: "◉" };
  })();

  const enterX = index % 2 === 0 ? -50 : 50;

  return (
    <motion.button
      ref={cardRef}
      initial={{ opacity: 0, x: enterX, y: 20 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.55, delay: 0.12 + index * 0.12, ease: [0.16, 1, 0.3, 1] }}
      style={{
        rotateX: isUnlocked ? rotateX : 0,
        rotateY: isUnlocked ? rotateY : 0,
        transformPerspective: 800,
        transformStyle: "preserve-3d",
      }}
      whileHover={isUnlocked ? { y: -8, scale: 1.018 } : {}}
      whileTap={isUnlocked ? { scale: 0.97 } : {}}
      onClick={() => isUnlocked && onSelect(caseData.id)}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => { setIsHovered(true); if (isUnlocked) onHover(accent.primary); }}
      onMouseLeave={handleMouseLeave}
      disabled={!isUnlocked}
      className="w-full text-left relative overflow-hidden holo-shimmer"
      style={{
        borderRadius: 20,
        background: isUnlocked
          ? `linear-gradient(148deg, ${accent.bg} 0%, rgba(8,8,14,0.94) 55%, rgba(4,4,8,0.98) 100%)`
          : "rgba(255,255,255,0.012)",
        border: `1px solid ${isUnlocked ? accent.primary + "28" : "rgba(255,255,255,0.04)"}`,
        cursor: isUnlocked ? "pointer" : "not-allowed",
        opacity: isUnlocked ? 1 : 0.28,
        textAlign: isAr ? "right" : "left",
        boxShadow: isUnlocked
          ? isHovered
            ? `0 20px 60px ${accent.glow}, 0 8px 24px rgba(0,0,0,0.70), inset 0 1px 0 rgba(255,255,255,0.05)`
            : `0 6px 28px rgba(0,0,0,0.60), 0 0 0 1px ${accent.primary}08, inset 0 1px 0 rgba(255,255,255,0.03)`
          : "0 2px 8px rgba(0,0,0,0.40)",
        transition: "box-shadow 0.45s ease, border-color 0.45s ease",
      } as React.CSSProperties}
      dir={isAr ? "rtl" : "ltr"}
      aria-label={`${isAr ? caseData.meta.title : caseData.meta.title_en} — ${statusBadge.label}`}
    >
      {/* Solved state particles */}
      {progressReady && progress.isCompleted && <SolvedParticles color={accent.primary} />}

      {/* Case number watermark */}
      <motion.div
        animate={isHovered ? { opacity: 0.045, x: isAr ? -8 : 8 } : { opacity: 0, x: 0 }}
        transition={{ duration: 0.5 }}
        className="absolute font-mono font-black pointer-events-none select-none"
        style={{
          fontSize: 110, color: accent.primary,
          [isAr ? "left" : "right"]: -8, bottom: -16,
          lineHeight: 1, letterSpacing: "-0.05em",
        }}
        aria-hidden="true"
      >
        {String(caseData.meta.sort_order ?? index + 1).padStart(2, "0")}
      </motion.div>

      {/* Top accent bar — folder tab */}
      <motion.div
        animate={isHovered && isUnlocked ? { scaleX: 1 } : { scaleX: 0.6 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="absolute top-0 rounded-t-[20px]"
        style={{
          [isAr ? "right" : "left"]: 20,
          width: "42%", height: 2.5,
          background: `linear-gradient(${isAr ? "270deg" : "90deg"}, ${accent.primary}, ${accent.primary}55, transparent)`,
          transformOrigin: isAr ? "right" : "left",
        }}
      />

      {/* Inner glow border on hover */}
      <AnimatePresence>
        {isHovered && isUnlocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: 20,
              boxShadow: `inset 0 0 60px ${accent.bg}`,
              border: `1px solid ${accent.primary}38`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Red thumbtack pin */}
      {isUnlocked && (
        <motion.div
          animate={isHovered ? { scale: 1.2, rotate: -5 } : { scale: 1, rotate: 0 }}
          transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
          className="absolute z-10"
          style={{
            width: 11, height: 11, top: 14,
            [isAr ? "right" : "left"]: 14,
          }}
        >
          <div style={{
            width: 11, height: 11, borderRadius: "50%",
            background: "radial-gradient(circle at 35% 32%, #f87171, #dc2626 55%, #991b1b)",
            boxShadow: "0 2px 6px rgba(0,0,0,0.55), 0 0 10px rgba(220,38,38,0.35), inset 0 1px 1px rgba(255,255,255,0.20)",
            position: "relative",
          }}>
            <div style={{
              position: "absolute", top: -5, left: "50%", transform: "translateX(-50%)",
              width: 1.5, height: 6,
              background: "linear-gradient(to bottom, rgba(107,114,128,0.7), transparent)",
              borderRadius: 999,
            }} />
          </div>
        </motion.div>
      )}

      {/* Content */}
      <div className="p-5 pt-6">
        {/* Row 1: file label + status */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex flex-col gap-1.5">
            {/* File badge row */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold rounded-md px-2 py-0.5"
                style={{
                  background: `${accent.primary}12`,
                  color: accent.primary,
                  fontSize: 8.5, letterSpacing: "0.12em",
                  border: `1px solid ${accent.primary}22`,
                }}>
                {isAr ? "ملف" : "FILE"} #{String(caseData.meta.sort_order ?? index + 1).padStart(2, "0")}
              </span>

              {/* Stars */}
              {progressReady && progress.stars > 0 && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  style={{ color: "#fbbf24", fontSize: 11, letterSpacing: "0.06em" }}
                >
                  {"★".repeat(progress.stars)}{"☆".repeat(3 - progress.stars)}
                </motion.div>
              )}
            </div>

            {/* Title */}
            <motion.h2
              animate={isHovered ? { x: isAr ? -4 : 4 } : { x: 0 }}
              transition={{ duration: 0.22 }}
              className="font-bold leading-tight"
              style={{ color: "#F0EBE2", fontSize: 17, letterSpacing: isAr ? "0" : "-0.02em" }}
            >
              {isAr ? caseData.meta.title : (caseData.meta.title_en || caseData.meta.title)}
            </motion.h2>

            {/* Subtitle */}
            <motion.p
              animate={isHovered ? { opacity: 1 } : { opacity: 0.58 }}
              transition={{ duration: 0.22 }}
              className="line-clamp-2"
              style={{ color: accent.primary, fontSize: 11.5, lineHeight: 1.5 }}
            >
              {isAr ? caseData.meta.subtitle : (CASE_SUBTITLES_EN[caseData.id] ?? caseData.meta.subtitle)}
            </motion.p>
          </div>

          {/* Status badge */}
          <motion.div
            animate={isHovered && isUnlocked ? { scale: 1.06 } : { scale: 1 }}
            className="status-badge flex-shrink-0"
            style={{
              color: statusBadge.color,
              borderColor: `${statusBadge.color}35`,
              background: `${statusBadge.color}10`,
              marginTop: 2,
            }}
          >
            <span style={{ fontSize: 9 }}>{statusBadge.icon}</span>
            <span>{statusBadge.label}</span>
          </motion.div>
        </div>

        {/* Row 2: location */}
        <div className="flex items-center gap-2 mb-4">
          <svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden="true">
            <path d="M5 0C2.24 0 0 2.24 0 5c0 3.75 5 7 5 7s5-3.25 5-7c0-2.76-2.24-5-5-5zm0 6.5A1.5 1.5 0 1 1 5 3.5a1.5 1.5 0 0 1 0 3z"
              fill={`${accent.primary}70`} />
          </svg>
          <span className="font-mono" style={{ color: "rgba(176,172,164,0.60)", fontSize: 10, letterSpacing: "0.04em" }}>
            {location}
          </span>
        </div>

        {/* Row 3: meta grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-1">
          {/* Difficulty */}
          <div className="rounded-xl p-2.5" style={{
            background: "rgba(0,0,0,0.32)", border: "1px solid rgba(255,255,255,0.035)",
          }}>
            <span className="label-micro block mb-1.5">{isAr ? "الصعوبة" : "DIFFICULTY"}</span>
            <div className="flex items-center gap-1 mt-1">
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={isHovered && i < diffScore ? { scale: [1, 1.5, 1] } : {}}
                  transition={{ duration: 0.3, delay: i * 0.07 }}
                  style={{
                    width: 5, height: 5, borderRadius: "50%",
                    background: i < diffScore
                      ? `radial-gradient(circle, ${accent.primary}, ${accent.primary}99)`
                      : "rgba(255,255,255,0.07)",
                    boxShadow: i < diffScore ? `0 0 6px ${accent.primary}60` : "none",
                  }}
                />
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="rounded-xl p-2.5" style={{
            background: "rgba(0,0,0,0.32)", border: "1px solid rgba(255,255,255,0.035)",
          }}>
            <span className="label-micro block mb-1.5">{isAr ? "المدة" : "DURATION"}</span>
            <div className="flex items-center gap-1 mt-1">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <circle cx="5" cy="5" r="4.5" stroke={accent.primary} strokeWidth="0.8" strokeOpacity="0.5"/>
                <path d="M5 2.5v2.5l1.5 1.5" stroke={accent.primary} strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.75"/>
              </svg>
              <span className="font-mono font-bold" style={{ color: "#D1D5DB", fontSize: 11 }}>
                {caseData.meta.estimated_time_minutes}{isAr ? "د" : "m"}
              </span>
            </div>
          </div>

          {/* Clues */}
          <div className="rounded-xl p-2.5" style={{
            background: "rgba(0,0,0,0.32)", border: "1px solid rgba(255,255,255,0.035)",
          }}>
            <span className="label-micro block mb-1.5">{isAr ? "الأدلة" : "CLUES"}</span>
            <div className="flex items-center gap-1 mt-1">
              <span style={{ fontSize: 9 }}>📎</span>
              <span className="font-mono font-bold" style={{ color: "#D1D5DB", fontSize: 11 }}>{evidenceCount}</span>
            </div>
          </div>
        </div>

        {/* Completion progress line */}
        {progressReady && progress.isCompleted && (
          <motion.div
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
            transition={{ delay: 0.25, duration: 0.5, ease: [0.16,1,0.3,1] }}
            className="mt-3 rounded-full overflow-hidden"
            style={{ height: 2, background: "rgba(255,255,255,0.04)", transformOrigin: isAr ? "right" : "left" }}
          >
            <div style={{ width: "100%", height: "100%",
              background: `linear-gradient(90deg, ${accent.primary}, ${accent.primary}44)`,
            }} />
          </motion.div>
        )}
      </div>

      {/* Bottom edge glow on hover */}
      <motion.div
        animate={isHovered && isUnlocked ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: 1.5,
          background: `linear-gradient(90deg, transparent, ${accent.primary}80, transparent)`,
          transformOrigin: "center",
        }}
      />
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

  const cases = useMemo(() => (casesFile as unknown as CasesFile)?.cases ?? [], []);
  const allIds = useMemo(() => cases.map((c) => c.id), [cases]);

  const [totalStars, setTotalStars] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [activeAccent, setActiveAccent] = useState("#D4944A");

  const subtitleText = isAr
    ? `${cases.length} قضايا غامضة تنتظر محققاً شجاعاً لكشفها`
    : `${cases.length} mysterious cases await a brave detective`;
  const typedSubtitle = useTypewriter(subtitleText, 22);

  useEffect(() => {
    const stars = allIds.reduce((acc, id) => acc + getCaseProgress(id).stars, 0);
    setTotalStars(stars);
  }, [allIds, resetKey]);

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
      className="h-[100dvh] w-full flex flex-col overflow-x-hidden overflow-y-auto noir-scroll-contain relative select-none desk-surface"
      style={{ fontFamily: "var(--font-cairo), 'Cairo', 'Noto Sans Arabic', system-ui, sans-serif" }}
    >
      {/* ── Atmospheric overlays ── */}
      <div className="film-grain" aria-hidden="true" />
      <div className="scan-lines" aria-hidden="true" />
      <AtmosphericBg activeAccent={activeAccent} />
      <DustMotes />
      <div className="desk-lamp-glow" aria-hidden="true" />

      <div className="relative z-[3] flex flex-col max-w-lg mx-auto w-full min-h-screen px-4">

        {/* ── Cinematic Header ── */}
        <motion.header
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="pt-12 pb-4 text-center"
        >
          {/* Logo + Tutorial row */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.75, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6"
          >
            <div className="flex items-center justify-center gap-5">
              {/* App icon with cinematic ring */}
              <div className="relative">
                {/* Pulsing outer ring */}
                <motion.div
                  animate={{ scale: [1, 1.10, 1], opacity: [0.18, 0.38, 0.18] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    position: "absolute", inset: -8, borderRadius: 34,
                    border: "1.5px solid rgba(212,148,74,0.35)",
                    pointerEvents: "none",
                  }}
                />
                {/* Second ring */}
                <motion.div
                  animate={{ scale: [1, 1.06, 1], opacity: [0.08, 0.18, 0.08] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.7 }}
                  style={{
                    position: "absolute", inset: -16, borderRadius: 40,
                    border: "1px solid rgba(212,148,74,0.15)",
                    pointerEvents: "none",
                  }}
                />
                {/* Icon container */}
                <motion.div
                  animate={{ rotate: [0, -1.5, 1.5, -0.8, 0] }}
                  transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    width: 94, height: 94, borderRadius: 26,
                    background: "linear-gradient(145deg, rgba(212,148,74,0.16), rgba(212,148,74,0.03))",
                    border: "1.5px solid rgba(212,148,74,0.38)",
                    overflow: "hidden",
                    boxShadow: "0 0 50px rgba(212,148,74,0.18), 0 0 100px rgba(212,148,74,0.07), inset 0 0 30px rgba(212,148,74,0.04)",
                    position: "relative",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <img
                    src="/ايقونه%20اللعبه.jpg"
                    alt="Unveiled Truth"
                    onLoad={() => setLogoLoaded(true)}
                    style={{
                      width: "100%", height: "100%", objectFit: "cover",
                      borderRadius: 24, opacity: logoLoaded ? 1 : 0,
                      transition: "opacity 0.55s ease",
                    }}
                  />
                  {/* Shimmer sweep */}
                  <motion.div
                    animate={{ x: ["-130%", "130%"] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                    style={{
                      position: "absolute", inset: 0,
                      background: "linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.06) 50%, transparent 80%)",
                      pointerEvents: "none",
                    }}
                  />
                </motion.div>
              </div>

              {/* Tutorial button */}
              <div className="relative">
                <motion.div
                  animate={{ scale: [1, 1.08, 1], opacity: [0.25, 0.45, 0.25] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    position: "absolute", inset: -5, borderRadius: 18,
                    border: "1px solid rgba(212,148,74,0.22)", pointerEvents: "none",
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.12, rotate: -8 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={() => { playClick(); setShowTutorial(true); }}
                  className="glass-panel-02 flex items-center justify-center"
                  style={{
                    width: 52, height: 52, borderRadius: 16,
                    fontSize: 22, cursor: "pointer",
                    border: "1.5px solid rgba(212,148,74,0.25)",
                    boxShadow: "0 4px 18px rgba(212,148,74,0.10)",
                    color: "#D4944A",
                  }}
                  aria-label={isAr ? "الدليل التعليمي" : "Tutorial"}
                >
                  📖
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Brand divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.22, duration: 0.75 }}
            className="flex items-center justify-center gap-3 mb-2.5"
            style={{ transformOrigin: "center" }}
          >
            <div style={{ height: 1, flex: 1, maxWidth: 72, background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.28))" }} />
            <span className="font-mono font-bold neon-flicker" style={{ color: "#D4944A", fontSize: 8.5, letterSpacing: "0.38em" }}>
              {isAr ? "كشف الحقيقة" : "UNVEILED TRUTH"}
            </span>
            <div style={{ height: 1, flex: 1, maxWidth: 72, background: "linear-gradient(270deg, transparent, rgba(212,148,74,0.28))" }} />
          </motion.div>

          {/* Main title */}
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32, duration: 0.55 }}
            className="font-bold text-balance"
            style={{ color: "#F0EBE2", fontSize: 28, lineHeight: 1.2, textShadow: "0 2px 24px rgba(0,0,0,0.55)" }}
          >
            {isAr ? "اختر قضيتك" : "Choose Your Case"}
          </motion.h1>

          {/* Typewriter subtitle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.42 }}
            className="mt-2"
            style={{ minHeight: 22 }}
          >
            <span style={{ color: "#6B6860", fontSize: 12.5, fontStyle: "italic" }}>
              {typedSubtitle}
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.65, repeat: Infinity }}
                style={{ color: "#D4944A" }}
                aria-hidden="true"
              >▌</motion.span>
            </span>
          </motion.div>

          {/* Detective rank / star tally */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.56 }}
            className="mt-4"
          >
            {totalStars > 0 ? (
              <motion.div
                whileHover={{ scale: 1.04 }}
                className="inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 glass-panel-01"
                style={{ border: "1px solid rgba(212,148,74,0.18)" }}
              >
                <motion.span
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                  style={{ color: "#fbbf24", fontSize: 12, letterSpacing: "0.06em" }}
                >
                  {"★".repeat(Math.min(totalStars, 12))}
                </motion.span>
                <span className="font-mono" style={{ color: "#706860", fontSize: 10 }}>
                  {totalStars} {isAr ? "نجمة" : "stars"}
                </span>
              </motion.div>
            ) : (
              <p className="font-mono" style={{ color: "#2E2C28", fontSize: 10, letterSpacing: "0.06em" }}>
                {isAr ? "ابدأ تحقيقك الأول" : "Begin your first investigation"}
              </p>
            )}
          </motion.div>

          {/* Horizontal rule */}
          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ delay: 0.62, duration: 0.6 }}
            className="mx-auto mt-5"
            style={{
              width: 110, height: 1.5, borderRadius: 999,
              background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.28), transparent)",
            }}
          />
        </motion.header>

        {/* ── Case Cards ── */}
        <main className="flex-1 pb-6 space-y-4" role="list">
          {cases.map((c, idx) => (
            <div key={`${c.id}-${resetKey}`} role="listitem">
              <CaseCard
                caseData={c}
                index={idx}
                isUnlocked={isCaseUnlocked(c.id, allIds)}
                onSelect={handleSelect}
                language={currentLanguage}
                onHover={setActiveAccent}
              />
            </div>
          ))}

          {cases.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16 px-6 rounded-2xl glass-panel-01"
            >
              <p style={{ fontSize: 42, marginBottom: 12 }}>🗂</p>
              <p style={{ color: "#6B6860", fontSize: 14 }}>{isAr ? "لا توجد قضايا متاحة" : "No cases available"}</p>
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
                transition={{ duration: 0.22 }}
                className="rounded-2xl p-4 glass-panel-01"
                style={{ border: "1px solid rgba(224,48,76,0.22)" }}
              >
                <p style={{ color: "#fca5a5", fontSize: 12.5, marginBottom: 14 }}>
                  {isAr ? "⚠️ هل أنت متأكد؟ كل التقدم سيُحذف!" : "⚠️ Are you sure? All progress will be lost!"}
                </p>
                <div className="flex gap-3 justify-center">
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.93 }}
                    onClick={handleResetAll}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold"
                    style={{ background: "rgba(224,48,76,0.10)", border: "1px solid rgba(224,48,76,0.38)", color: "#fca5a5", cursor: "pointer" }}
                  >
                    {isAr ? "نعم، احذف الكل" : "Yes, Reset All"}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.93 }}
                    onClick={() => setShowResetConfirm(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold"
                    style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", color: "#706860", cursor: "pointer" }}
                  >
                    {isAr ? "إلغاء" : "Cancel"}
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="reset-btn"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                whileHover={{ color: "#E0304C" }} whileTap={{ scale: 0.9 }}
                onClick={() => { playClick(); setShowResetConfirm(true); }}
                className="font-mono transition-colors"
                style={{ color: "#2A2826", fontSize: 10.5, cursor: "pointer", background: "none", border: "none", letterSpacing: "0.06em" }}
              >
                {isAr ? "إعادة ضبط التقدم" : "Reset All Progress"}
              </motion.button>
            )}
          </AnimatePresence>

          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
            className="font-mono mt-4"
            style={{ color: "#1C1C1A", fontSize: 8, letterSpacing: "0.14em" }}
          >
            UNVEILED TRUTH v1.2.0
          </motion.p>
        </footer>

        {/* ── Tutorial overlay ── */}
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
