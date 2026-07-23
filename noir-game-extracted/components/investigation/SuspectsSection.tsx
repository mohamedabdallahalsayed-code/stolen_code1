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
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex-1 overflow-y-auto noir-scroll-contain"
      role="tabpanel"
      aria-label={t("tab_suspects")}
      dir={isAr ? "rtl" : "ltr"}
    >
      <div className="p-4 space-y-3">
        <p
          className="font-mono px-1"
          style={{
            color: "var(--noir-text-muted, #6B7280)",
            fontSize: 10,
            letterSpacing: "0.08em",
            textAlign: isAr ? "right" : "left",
          }}
        >
          {suspects?.length ?? 0} {t("tab_suspects")} —{" "}
          {isAr ? "اضغط للاستجواب" : "Tap to interrogate"}
        </p>

        {suspects.map((s) => (
          <motion.button
            key={s.id}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              playClick();
              onSelectSuspect(s.id);
            }}
            className="w-full rounded-xl p-3"
            style={{
              background: "var(--noir-bg-alt, #16100C)",
              border: `1px solid ${
                confessed.has(s.id)
                  ? "rgba(34,197,94,0.5)"
                  : "var(--noir-border, rgba(245,166,35,0.2))"
              }`,
              cursor: "pointer",
              textAlign: isAr ? "right" : "left",
            }}
          >
            <div
              className={`flex items-start justify-between gap-3 mb-2 ${
                isAr ? "flex-row" : "flex-row-reverse"
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3
                    className="font-bold"
                    style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 16 }}
                  >
                    {isAr ? s.name : (s.name_en || s.name)}
                  </h3>
                  {confessed.has(s.id) && (
                    <span className="font-mono" style={{ color: "#22c55e", fontSize: 9, fontWeight: 700 }}>
                      ✓ {isAr ? "اعترفت" : "Confessed"}
                    </span>
                  )}
                </div>
                <p style={{ color: "var(--noir-accent, #D4944A)", fontSize: 11 }}>
                  {translateSuspectRole(s.id, s.role)}
                </p>
              </div>

              {/* Avatar placeholder */}
              <div
                className="flex items-center justify-center rounded-full flex-shrink-0 relative overflow-hidden"
                style={{
                  width: 44,
                  height: 44,
                  background: "linear-gradient(135deg, rgba(245,166,35,0.2) 0%, rgba(245,166,35,0.05) 100%)",
                  border: "1px solid rgba(245,166,35,0.3)",
                  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.5)",
                }}
                aria-hidden="true"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(245,166,35,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>

            <p
              className="leading-relaxed mb-3"
              style={{
                color: "var(--noir-text-muted, #9CA3AF)",
                fontSize: 12,
                lineHeight: 1.6,
                textAlign: isAr ? "right" : "left",
              }}
            >
              {translateSuspectBio(s.id, s.bio)}
            </p>

            <StressBar suspect={s} stress={stress[s.id] ?? 0} language={currentLanguage} />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
