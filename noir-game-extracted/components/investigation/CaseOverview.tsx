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

export default function CaseOverview({
  caseData,
  currentLanguage,
  t,
  onStartInvestigation,
}: CaseOverviewProps) {
  const isAr = currentLanguage === "ar";
  const meta = caseData?.meta;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex-1 overflow-y-auto noir-scroll-contain p-5"
      role="tabpanel"
      aria-label={t("tab_case")}
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Case header card */}
      <div
        className="rounded-xl p-5 mb-4"
        style={{
          background: "var(--noir-bg-alt, #16100C)",
          border: "1px solid var(--noir-border, rgba(245,166,35,0.25))",
        }}
      >
        <p
          className="font-mono mb-2"
          style={{ color: "var(--noir-accent, #D4944A)", fontSize: 10, letterSpacing: "0.1em" }}
        >
          {t("case_file_no")} {caseData?.id?.toUpperCase()}
        </p>
        <h2
          className="font-bold text-balance mb-1"
          style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 22 }}
        >
          {isAr ? meta?.title : (meta?.title_en || meta?.title)}
        </h2>
        <p style={{ color: "var(--noir-accent, #D4944A)", fontSize: 13 }}>
          {isAr
            ? meta?.subtitle
            : "Tech lab. Theft in the dark. A drugged scientist."}
        </p>
      </div>

      {/* Crime summary */}
      <div
        className="rounded-xl p-5 mb-4"
        style={{
          background: "var(--noir-bg-card, rgba(255,255,255,0.03))",
          border: "1px solid var(--noir-border, rgba(255,255,255,0.08))",
        }}
      >
        <h3
          className="font-semibold mb-2"
          style={{ color: "var(--noir-accent, #D4944A)", fontSize: 13 }}
        >
          {t("crime_summary")}
        </h3>
        <p
          className="leading-relaxed"
          style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontSize: 14, lineHeight: 1.8 }}
        >
          {isAr
            ? meta?.description
            : "On the night before TechNova's major launch, the source code of its revolutionary AI model was stolen. The lead developer was found drugged on the server room floor. Three suspects. No time for mistakes."}
        </p>
      </div>

      {/* Background story */}
      <div
        className="rounded-xl p-5 mb-4"
        style={{
          background: "var(--noir-bg-card, rgba(255,255,255,0.03))",
          border: "1px solid var(--noir-border, rgba(255,255,255,0.08))",
        }}
      >
        <h3
          className="font-semibold mb-2"
          style={{ color: "var(--noir-accent, #D4944A)", fontSize: 13 }}
        >
          {t("crime_background")}
        </h3>
        <p
          className="leading-relaxed"
          style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontSize: 14, lineHeight: 1.8 }}
        >
          {isAr
            ? meta?.background_story
            : "TechNova Labs is a startup on the verge of launching a revolutionary AI model that will disrupt the market. But 6 hours before the press conference, the source code completely disappeared. Lead developer Alex Peters was found unconscious in server room B in the basement."}
        </p>
      </div>

      {/* Difficulty + time grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div
          className="rounded-xl p-4 text-center"
          style={{
            background: "var(--noir-bg-card, rgba(255,255,255,0.03))",
            border: "1px solid var(--noir-border, rgba(255,255,255,0.08))",
          }}
        >
          <p style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 10 }}>
            {t("difficulty")}
          </p>
          <p className="font-bold" style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 15 }}>
            {"★".repeat(Math.max(0, Math.min(5, meta?.difficulty_score ?? 0)))}
            {"☆".repeat(Math.max(0, 5 - (meta?.difficulty_score ?? 0)))}
          </p>
        </div>
        <div
          className="rounded-xl p-4 text-center"
          style={{
            background: "var(--noir-bg-card, rgba(255,255,255,0.03))",
            border: "1px solid var(--noir-border, rgba(255,255,255,0.08))",
          }}
        >
          <p style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 10 }}>
            {t("estimated_time")}
          </p>
          <p
            className="font-bold font-mono"
            style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 15 }}
          >
            {meta?.estimated_time_minutes} {t("minutes")}
          </p>
        </div>
      </div>

      {/* CTA */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={onStartInvestigation}
        className="w-full font-semibold"
        style={{
          background:
            "linear-gradient(135deg,var(--noir-btn-dark-bg, #1a0f00),var(--noir-btn-dark-hover, #2c1a00))",
          border: "1px solid #D4944A",
          color: "var(--noir-accent, #D4944A)",
          borderRadius: 12,
          padding: "14px 0",
          fontSize: 14,
          cursor: "pointer",
          letterSpacing: "0.04em",
        }}
      >
        {t("start_investigation")}
      </motion.button>
    </motion.div>
  );
}
