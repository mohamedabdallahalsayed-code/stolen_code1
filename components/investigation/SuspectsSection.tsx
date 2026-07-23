"use client";

import React from "react";
import { motion } from "motion/react";
import { type Suspect, type DialogueOption } from "@/lib/game-types";
import { type TranslationFn } from "@/app/context/SettingsContext";
import DialogueSystem, { StressBar } from "./DialogueSystem";

interface SuspectsSectionProps {
  suspects: Suspect[];
  stress: Record<string, number>;
  collectedIds: Set<string>;
  connectedPairs: Set<string>;
  unlockedQuestions: Record<string, Set<string>>;
  currentNodeId: Record<string, string>;
  confessed: Set<string>;
  activeSuspectId: string | null;
  currentLanguage: "ar" | "en";
  t: TranslationFn;
  playClick: () => void;
  isOptionAvailable: (suspectId: string, opt: DialogueOption) => boolean;
  onChooseOption: (suspect: Suspect, opt: DialogueOption) => void;
  onSelectSuspect: (id: string) => void;
  onDeselectSuspect: () => void;
  translateSuspectRole: (id: string, fallback: string) => string;
  translateSuspectBio: (id: string, fallback: string) => string;
  translateDialogueText: (nodeId: string, fallback: string) => string;
  translateDialogueOptionLabel: (optId: string, fallback: string) => string;
}

export default function SuspectsSection({
  suspects,
  stress,
  collectedIds,
  connectedPairs,
  unlockedQuestions,
  currentNodeId,
  confessed,
  activeSuspectId,
  currentLanguage,
  t,
  playClick,
  isOptionAvailable,
  onChooseOption,
  onSelectSuspect,
  onDeselectSuspect,
  translateSuspectRole,
  translateSuspectBio,
  translateDialogueText,
  translateDialogueOptionLabel,
}: SuspectsSectionProps) {
  const isAr = currentLanguage === "ar";

  if (activeSuspectId) {
    const suspect = suspects.find((s) => s.id === activeSuspectId);
    if (!suspect) return null;

    const node =
      suspect.dialogue_tree?.nodes?.[currentNodeId[suspect.id]] ??
      suspect.dialogue_tree?.nodes?.[suspect.dialogue_tree?.fallback_node_id ?? ""];
    if (!node) return null;

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
        className="flex-1 overflow-hidden flex flex-col"
        dir={isAr ? "rtl" : "ltr"}
      >
        <DialogueSystem
          suspect={suspect}
          node={node}
          currentNodeId={currentNodeId[suspect.id] ?? ""}
          currentLanguage={currentLanguage}
          stress={stress[suspect.id] ?? 0}
          isOptionAvailable={isOptionAvailable}
          onChooseOption={onChooseOption}
          onBack={onDeselectSuspect}
          translateSuspectRole={translateSuspectRole}
          translateDialogueText={translateDialogueText}
          translateDialogueOptionLabel={translateDialogueOptionLabel}
          t={t}
          playClick={playClick}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto noir-scroll-contain"
      role="tabpanel"
      aria-label={t("tab_suspects")}
      dir={isAr ? "rtl" : "ltr"}
    >
      <div className="p-4 space-y-3">
        <p
          className="font-mono px-0.5"
          style={{ color: "rgba(176,172,164,0.35)", fontSize: 9.5, letterSpacing: "0.10em", textAlign: isAr ? "right" : "left" }}
        >
          {suspects?.length ?? 0} {t("tab_suspects")} — {isAr ? "اضغط للاستجواب" : "Tap to interrogate"}
        </p>

        {suspects.map((s, idx) => {
          const isConfessed = confessed.has(s.id);
          const suspectStress = stress[s.id] ?? 0;
          const stressHigh = suspectStress >= 80;

          return (
            <motion.button
              key={s.id}
              initial={{ opacity: 0, x: isAr ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, boxShadow: isConfessed ? "0 12px 36px rgba(34,197,94,0.15)" : "0 12px 36px rgba(212,148,74,0.12)" }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { playClick(); onSelectSuspect(s.id); }}
              className="w-full rounded-2xl p-4 relative overflow-hidden holo-shimmer"
              style={{
                background: isConfessed
                  ? "linear-gradient(148deg, rgba(34,197,94,0.06) 0%, rgba(4,4,8,0.97) 65%)"
                  : stressHigh
                  ? "linear-gradient(148deg, rgba(224,48,76,0.05) 0%, rgba(4,4,8,0.97) 65%)"
                  : "linear-gradient(148deg, rgba(212,148,74,0.045) 0%, rgba(4,4,8,0.97) 65%)",
                border: `1px solid ${isConfessed ? "rgba(34,197,94,0.28)" : stressHigh ? "rgba(224,48,76,0.20)" : "rgba(212,148,74,0.14)"}`,
                cursor: "pointer",
                textAlign: isAr ? "right" : "left",
                transition: "box-shadow 0.30s ease, border-color 0.30s ease",
              }}
            >
              {/* Accent side bar */}
              <div style={{
                position: "absolute", top: 0, bottom: 0,
                [isAr ? "right" : "left"]: 0,
                width: 2.5, borderRadius: isAr ? "0 12px 12px 0" : "12px 0 0 12px",
                background: isConfessed ? "#22c55e" : stressHigh ? "#E0304C" : "#D4944A",
                opacity: 0.55,
              }} />

              <div className="flex items-start gap-3.5">
                {/* Avatar */}
                <div
                  className="flex items-center justify-center rounded-2xl flex-shrink-0 relative overflow-hidden"
                  style={{
                    width: 50, height: 50,
                    background: isConfessed
                      ? "rgba(34,197,94,0.08)"
                      : "linear-gradient(135deg, rgba(212,148,74,0.12) 0%, rgba(212,148,74,0.03) 100%)",
                    border: `1.5px solid ${isConfessed ? "rgba(34,197,94,0.30)" : "rgba(212,148,74,0.20)"}`,
                    boxShadow: `inset 0 2px 6px rgba(0,0,0,0.50), ${isConfessed ? "0 0 16px rgba(34,197,94,0.08)" : ""}`,
                  }}
                  aria-hidden="true"
                >
                  {isConfessed ? (
                    <span style={{ fontSize: 20, filter: "drop-shadow(0 0 6px rgba(34,197,94,0.55))" }}>✓</span>
                  ) : (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(212,148,74,0.65)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  {/* Name + badge row */}
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <h3 className="font-bold leading-tight" style={{ color: "#F0EBE2", fontSize: 15.5 }}>
                      {isAr ? s.name : (s.name_en || s.name)}
                    </h3>
                    {isConfessed && (
                      <span
                        className="font-mono font-bold px-2 py-0.5 rounded-full"
                        style={{ color: "#22c55e", fontSize: 8.5, background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.25)", letterSpacing: "0.07em" }}
                      >
                        {isAr ? "اعترف" : "CONFESSED"}
                      </span>
                    )}
                    {stressHigh && !isConfessed && (
                      <motion.span
                        animate={{ opacity: [0.7, 1, 0.7] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="font-mono font-bold px-2 py-0.5 rounded-full"
                        style={{ color: "#E0304C", fontSize: 8.5, background: "rgba(224,48,76,0.08)", border: "1px solid rgba(224,48,76,0.22)", letterSpacing: "0.07em" }}
                      >
                        {isAr ? "ضغط عالٍ" : "HIGH STRESS"}
                      </motion.span>
                    )}
                  </div>

                  {/* Role */}
                  <p style={{ color: "#D4944A", fontSize: 10.5, marginBottom: 8 }}>
                    {translateSuspectRole(s.id, s.role)}
                  </p>

                  {/* Bio */}
                  <p className="leading-relaxed mb-3" style={{ color: "#8A8680", fontSize: 12, lineHeight: 1.6, textAlign: isAr ? "right" : "left" }}>
                    {translateSuspectBio(s.id, s.bio)}
                  </p>

                  {/* Stress bar */}
                  <StressBar suspect={s} stress={suspectStress} language={currentLanguage} />
                </div>
              </div>

              {/* Interrogate CTA hint */}
              <motion.p
                className="font-mono mt-3 pt-2"
                style={{
                  color: "rgba(212,148,74,0.28)", fontSize: 8.5, letterSpacing: "0.10em",
                  borderTop: "1px solid rgba(255,255,255,0.03)",
                  textAlign: isAr ? "right" : "left",
                }}
              >
                {isAr ? "← اضغط للبدء في الاستجواب" : "Tap to begin interrogation →"}
              </motion.p>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
