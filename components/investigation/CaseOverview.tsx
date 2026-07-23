"use client";

import React from "react";
import { motion } from "motion/react";
import { type CaseData } from "@/lib/game-types";
import { type TranslationFn } from "@/app/context/SettingsContext";

interface CaseOverviewProps {
  caseData: CaseData;
  currentLanguage: "ar" | "en";
  t: TranslationFn;
  onStartInvestigation: () => void;
}

const EN_OVERRIDES: Record<string, { subtitle?: string; description?: string; background?: string }> = {
  case_001: {
    subtitle: "Tech lab. Theft in the dark. A drugged scientist.",
    description:
      "On the night before TechNova's major launch, the source code of its revolutionary AI model was stolen. The lead developer was found drugged on the server room floor. Three suspects. No time for mistakes.",
    background:
      "TechNova Labs is a startup on the verge of launching a revolutionary AI model that will disrupt the market. But 6 hours before the press conference, the source code completely disappeared. Lead developer Alex Peters was found unconscious in server room B.",
  },
};

// ── Case colour per ID ────────────────────────────────────────────────────────
const CASE_ACCENT: Record<string, string> = {
  case_001: "#D4944A",
  case_002: "#2ABAC8",
  case_003: "#A855C8",
  case_004: "#E0304C",
};

export default function CaseOverview({
  caseData,
  currentLanguage,
  t,
  onStartInvestigation,
}: CaseOverviewProps) {
  const isAr = currentLanguage === "ar";
  const meta = caseData?.meta;
  const accent = CASE_ACCENT[caseData?.id] ?? "#D4944A";
  const en = EN_OVERRIDES[caseData?.id] ?? {};

  const subtitle = isAr ? meta?.subtitle : (en.subtitle ?? meta?.subtitle);
  const description = isAr ? meta?.description : (en.description ?? meta?.description);
  const background = isAr ? meta?.background_story : (en.background ?? meta?.background_story);
  const diffScore = meta?.difficulty_score ?? 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto noir-scroll-contain p-5 space-y-4"
      role="tabpanel"
      aria-label={t("tab_case")}
      dir={isAr ? "rtl" : "ltr"}
    >

      {/* ── Hero card ─────────────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5 relative overflow-hidden holo-shimmer depth-02"
        style={{
          background: `linear-gradient(148deg, ${accent}08 0%, rgba(6,6,10,0.96) 60%, rgba(4,4,8,0.99) 100%)`,
          border: `1px solid ${accent}22`,
        }}
      >
        {/* Top accent tab */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.18, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: "absolute", top: 0, [isAr ? "right" : "left"]: 20,
            width: "45%", height: 2.5,
            background: `linear-gradient(${isAr ? "270deg" : "90deg"}, ${accent}, ${accent}44, transparent)`,
            transformOrigin: isAr ? "right" : "left",
          }}
        />

        {/* File ID */}
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }}
          className="font-mono font-bold mb-3"
          style={{ color: accent, fontSize: 9, letterSpacing: "0.18em" }}
        >
          {t("case_file_no")} {caseData?.id?.toUpperCase()}
        </motion.p>

        <motion.h2
          initial={{ opacity: 0, x: isAr ? 16 : -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.16, duration: 0.45 }}
          className="font-bold text-balance mb-1.5 leading-tight"
          style={{ color: "#F0EBE2", fontSize: 22 }}
        >
          {isAr ? meta?.title : (meta?.title_en || meta?.title)}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.22 }}
          style={{ color: accent, fontSize: 13, lineHeight: 1.5 }}
        >
          {subtitle}
        </motion.p>

        {/* Meta pills */}
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="flex items-center gap-3 flex-wrap mt-4"
        >
          {/* Difficulty */}
          <div
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5"
            style={{ background: `${accent}0E`, border: `1px solid ${accent}22` }}
          >
            <span className="font-mono" style={{ color: "rgba(176,172,164,0.50)", fontSize: 8.5, letterSpacing: "0.08em" }}>
              {t("difficulty")}
            </span>
            <div className="flex items-center gap-0.5">
              {[...Array(4)].map((_, i) => (
                <span
                  key={i}
                  style={{
                    display: "inline-block", width: 5, height: 5, borderRadius: "50%",
                    background: i < diffScore
                      ? `radial-gradient(circle, ${accent}, ${accent}88)`
                      : "rgba(255,255,255,0.05)",
                    boxShadow: i < diffScore ? `0 0 5px ${accent}55` : "none",
                  }}
                />
              ))}
            </div>
          </div>

          {/* Duration */}
          <div
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5"
            style={{ background: `${accent}0E`, border: `1px solid ${accent}22` }}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <circle cx="5" cy="5" r="4.5" stroke={accent} strokeWidth="0.8" strokeOpacity="0.6"/>
              <path d="M5 2.5v2.5l1.5 1.5" stroke={accent} strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.8"/>
            </svg>
            <span className="font-mono font-bold" style={{ color: "#D1D5DB", fontSize: 11 }}>
              {meta?.estimated_time_minutes} {t("minutes")}
            </span>
          </div>
        </motion.div>
      </div>

      {/* ── Crime summary ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.35 }}
        className="rounded-2xl p-5 relative overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.018)",
          border: "1px solid rgba(255,255,255,0.055)",
        }}
      >
        {/* Section label */}
        <div className="flex items-center gap-2 mb-3">
          <div style={{ width: 2.5, height: 14, borderRadius: 999, background: accent, opacity: 0.75, flexShrink: 0 }} />
          <h3 className="font-mono font-bold" style={{ color: accent, fontSize: 9.5, letterSpacing: "0.14em" }}>
            {t("crime_summary")}
          </h3>
        </div>
        <p className="leading-relaxed" style={{ color: "#C8C4BC", fontSize: 13.5, lineHeight: 1.8 }}>
          {description}
        </p>
      </motion.div>

      {/* ── Background story ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.35 }}
        className="rounded-2xl p-5 relative overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.018)",
          border: "1px solid rgba(255,255,255,0.055)",
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <div style={{ width: 2.5, height: 14, borderRadius: 999, background: "rgba(176,172,164,0.38)", flexShrink: 0 }} />
          <h3 className="font-mono font-bold" style={{ color: "rgba(176,172,164,0.65)", fontSize: 9.5, letterSpacing: "0.14em" }}>
            {t("crime_background")}
          </h3>
        </div>
        <p className="leading-relaxed" style={{ color: "#9C9890", fontSize: 13, lineHeight: 1.8 }}>
          {background}
        </p>
      </motion.div>

      {/* ── CTA Button ────────────────────────────────────────────────────── */}
      <motion.button
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.40 }}
        whileHover={{ y: -3, boxShadow: `0 12px 40px ${accent}35, 0 0 0 1px ${accent}45` }}
        whileTap={{ scale: 0.97, y: 0 }}
        onClick={onStartInvestigation}
        className="w-full font-bold rounded-2xl relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${accent}14 0%, rgba(4,4,8,0.95) 100%)`,
          border: `1.5px solid ${accent}50`,
          color: accent,
          padding: "16px 0",
          fontSize: 13.5,
          cursor: "pointer",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          transition: "box-shadow 0.35s ease, transform 0.25s ease",
          boxShadow: `0 4px 24px ${accent}16`,
        }}
      >
        {/* Internal shimmer */}
        <motion.div
          animate={{ x: ["-130%", "130%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          style={{
            position: "absolute", inset: 0,
            background: `linear-gradient(90deg, transparent 20%, ${accent}10 50%, transparent 80%)`,
            pointerEvents: "none",
          }}
        />
        <span style={{ position: "relative", zIndex: 1 }}>
          {t("start_investigation")}
        </span>
      </motion.button>
    </motion.div>
  );
}
