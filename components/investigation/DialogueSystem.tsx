"use client";

import React from "react";
import { type TranslationFn } from "@/app/context/SettingsContext";
import { type DialogueNode, type DialogueOption, type Suspect } from "@/lib/game-types";

interface DialogueSystemProps {
  suspect: Suspect;
  node: DialogueNode;
  currentNodeId: string;
  currentLanguage: "ar" | "en";
  stress: number;
  isOptionAvailable: (suspectId: string, opt: DialogueOption) => boolean;
  onChooseOption: (suspect: Suspect, opt: DialogueOption) => void;
  onBack: () => void;
  translateSuspectRole: (id: string, fallback: string) => string;
  translateDialogueText: (nodeId: string, fallback: string) => string;
  translateDialogueOptionLabel: (optId: string, fallback: string) => string;
  t: TranslationFn;
  playClick: () => void;
}

function StressBar({ suspect, stress, language = "ar" }: { suspect: Suspect; stress: number; language?: "ar" | "en" }) {
  const m = suspect?.stress_meter;
  if (!m) return null;
  const pct = Math.min(100, (stress / (m.max_value || 100)) * 100);
  const color =
    stress >= 66 ? m.ui_color_high : stress >= 33 ? m.ui_color_mid : m.ui_color_low;
  return (
    <div className="w-full" aria-label={`stress ${stress}`}>
      <div className="flex items-center justify-between mb-1">
        <span style={{ color: "var(--noir-text-muted, #9CA3AF)", fontSize: 9 }}>
          {language === "ar" ? "الضغط" : "Stress"}
        </span>
        <span className="font-mono" style={{ color, fontSize: 10, fontWeight: 700 }}>
          {Math.round(stress)}%
        </span>
      </div>
      <div
        style={{
          background: "rgba(255,255,255,0.08)",
          borderRadius: 999,
          height: 8,
          overflow: "hidden",
          boxShadow: "inset 0 1px 2px rgba(0,0,0,0.4)"
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: color,
            borderRadius: 999,
            transition: "width 0.6s ease, background 0.4s ease",
            boxShadow: `0 0 8px ${color}80`
          }}
        />
      </div>
    </div>
  );
}

export default function DialogueSystem({
  suspect,
  node,
  currentNodeId,
  currentLanguage,
  stress,
  isOptionAvailable,
  onChooseOption,
  onBack,
  translateSuspectRole,
  translateDialogueText,
  translateDialogueOptionLabel,
  t,
  playClick,
}: DialogueSystemProps) {
  const isAr = currentLanguage === "ar";

  return (
    <div className="flex flex-col h-full">
      {/* Interrogation header */}
      <div
        className={`flex items-center justify-between p-4 flex-shrink-0 ${isAr ? "flex-row" : "flex-row-reverse"}`}
        style={{
          background: "var(--noir-bg-alt, #16100C)",
          borderBottom: "1px solid var(--noir-border, rgba(245,166,35,0.2))",
        }}
      >
        <button
          onClick={() => { playClick(); onBack(); }}
          style={{
            background: "none",
            border: "none",
            color: "var(--noir-text-muted, #9CA3AF)",
            fontSize: 13,
            cursor: "pointer",
          }}
          aria-label={t("dialogue_back")}
        >
          {isAr ? "→ عودة" : "← Back"}
        </button>
        <div
          className="flex-1 mr-3 ml-3"
          style={{ textAlign: isAr ? "right" : "left" }}
        >
          <h3 className="font-bold" style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 15 }}>
            {isAr ? suspect.name : (suspect.name_en || suspect.name)}
          </h3>
          <p style={{ color: "var(--noir-accent, #D4944A)", fontSize: 10 }}>
            {translateSuspectRole(suspect.id, suspect.role)}
          </p>
        </div>
      </div>

      {/* Stress bar */}
      <div className="px-4 pt-3 flex-shrink-0">
        <StressBar suspect={suspect} stress={stress} language={currentLanguage} />
      </div>

      {/* Dialogue area */}
      <div className="flex-1 overflow-y-auto noir-scroll-contain p-4">
        {/* Speech bubble */}
        <div
          className="rounded-xl p-4 mb-4"
          style={{
            background: node.is_confession_node
              ? "rgba(34,197,94,0.08)"
              : "var(--noir-ghost, rgba(255,255,255,0.04))",
            border: `1px solid ${
              node.is_confession_node
                ? "rgba(34,197,94,0.4)"
                : "var(--noir-ghost-border, rgba(255,255,255,0.1))"
            }`,
            textAlign: isAr ? "right" : "left",
          }}
        >
          <p
            className="font-mono mb-2"
            style={{
              color: "var(--noir-text-muted, #6B7280)",
              fontSize: 9,
              letterSpacing: "0.08em",
            }}
          >
            {isAr ? suspect.name : (suspect.name_en || suspect.name)} — [{node.emotion}]
          </p>
          <p
            className="leading-relaxed"
            style={{
              color: "var(--noir-text-secondary, #E5E7EB)",
              fontSize: 15,
              lineHeight: 1.8,
            }}
          >
            &ldquo;{translateDialogueText(currentNodeId, node.text)}&rdquo;
          </p>
        </div>

        {/* Question prompt label */}
        <p
          className="font-mono mb-2 px-1"
          style={{
            color: "var(--noir-accent, #D4944A)",
            fontSize: 10,
            letterSpacing: "0.08em",
            textAlign: isAr ? "right" : "left",
          }}
        >
          ● {isAr ? "اختر سؤالك:" : "Choose question:"}
        </p>

        {/* Option buttons */}
        <div className="space-y-2">
          {(node.options ?? []).map((opt) => {
            const available = isOptionAvailable(suspect.id, opt);
            return (
              <button
                key={opt.id}
                disabled={!available}
                onClick={() => {
                  playClick();
                  onChooseOption(suspect, opt);
                }}
                className="w-full rounded-lg p-3 transition-transform active:scale-[0.98]"
                style={{
                  background: available
                    ? "var(--noir-bg-card, #1a1208)"
                    : "var(--noir-ghost, rgba(255,255,255,0.02))",
                  border: `1px solid ${
                    available
                      ? "var(--noir-border, rgba(245,166,35,0.4))"
                      : "var(--noir-ghost-border, rgba(255,255,255,0.06))"
                  }`,
                  color: available
                    ? "var(--noir-text-secondary, #E5E7EB)"
                    : "var(--noir-text-muted, #4B5563)",
                  fontSize: 13,
                  lineHeight: 1.6,
                  cursor: available ? "pointer" : "not-allowed",
                  opacity: available ? 1 : 0.6,
                  textAlign: isAr ? "right" : "left",
                }}
              >
                {!available && <span aria-hidden="true">🔒 </span>}
                {translateDialogueOptionLabel(opt.id, opt.label)}
                {available && (opt.stress_delta ?? 0) > 0 && (
                  <span className="font-mono" style={{ color: "#ef4444", fontSize: 10 }}>
                    {" "}(+{opt.stress_delta} {isAr ? "توتر" : "stress"})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { StressBar };
