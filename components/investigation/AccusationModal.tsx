"use client";

import React, { useState, useCallback } from "react";
import { motion } from "motion/react";
import { type AccusationOptions, type EvidenceItem } from "@/lib/game-types";
import { type ObfuscatedSolution, verifySolution } from "@/lib/solution-obfuscator";
import { type TranslationFn } from "@/app/context/SettingsContext";

interface AccusationModalProps {
  caseId: string;
  accusationOptions: AccusationOptions;
  obfuscatedSolution: ObfuscatedSolution;
  penalty: number;
  accusationsRemaining: number;
  collectedEvidence: EvidenceItem[];
  currentLanguage: "ar" | "en";
  t: TranslationFn;
  playClick: () => void;
  triggerHaptic: () => void;
  onWin: () => void;
  onWrongAccusation: () => void;
  translateMotive: (id: string, fallback?: string) => string;
  translateMethod: (id: string, fallback?: string) => string;
  translateLocation: (id: string, fallback?: string) => string;
  translateEvidenceTitle: (id: string, fallback: string) => string;
  pushToast: (message: string, tone?: "info" | "success" | "danger") => void;
}

const getSelectStyle = (isAr: boolean): React.CSSProperties => ({
  width: "100%",
  background: "rgba(255,255,255,0.025)",
  border: "1px solid rgba(212,148,74,0.18)",
  color: "#E8E4DC",
  borderRadius: 14,
  padding: isAr ? "13px 16px 13px 40px" : "13px 40px 13px 16px",
  fontSize: 13.5,
  appearance: "none",
  touchAction: "manipulation",
  userSelect: "none",
  fontFamily: "inherit",
  outline: "none",
  cursor: "pointer",
  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23D4944A' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: isAr ? "left 14px center" : "right 14px center",
  backgroundSize: "14px",
  transition: "border-color 0.22s ease, box-shadow 0.22s ease",
});

export default function AccusationModal({
  caseId,
  accusationOptions,
  obfuscatedSolution,
  penalty,
  accusationsRemaining,
  collectedEvidence,
  currentLanguage,
  t,
  playClick,
  triggerHaptic,
  onWin,
  onWrongAccusation,
  translateMotive,
  translateMethod,
  translateLocation,
  translateEvidenceTitle,
  pushToast,
}: AccusationModalProps) {
  const isAr = currentLanguage === "ar";
  const submittingRef = React.useRef(false);

  const [accSuspect, setAccSuspect] = useState("");
  const [accMotive, setAccMotive]   = useState("");
  const [accMethod, setAccMethod]   = useState("");
  const [accLocation, setAccLocation] = useState("");
  const [accEvidence, setAccEvidence] = useState("");

  const handleSubmit = useCallback(() => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    playClick();

    if (!accSuspect || !accMotive || !accMethod || !accLocation || !accEvidence) {
      pushToast(
        isAr
          ? "⚠️ أكمل جميع الحقول قبل تأكيد الاتهام."
          : "⚠️ Please complete all fields before confirming the accusation.",
        "danger"
      );
      submittingRef.current = false;
      return;
    }

    const isCorrect = verifySolution(
      {
        suspect_id:  accSuspect,
        motive_id:   accMotive,
        method_id:   accMethod,
        location_id: accLocation,
        evidence_id: accEvidence,
      },
      obfuscatedSolution,
      caseId,
    );

    if (isCorrect) {
      onWin();
      // keep submittingRef true — game is over
      return;
    }

    // Wrong accusation
    triggerHaptic();
    submittingRef.current = false;
    onWrongAccusation();
  }, [
    accSuspect, accMotive, accMethod, accLocation, accEvidence,
    obfuscatedSolution, caseId, isAr, playClick, triggerHaptic,
    onWin, onWrongAccusation, pushToast,
  ]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex-1 flex flex-col overflow-hidden relative"
      role="tabpanel"
      aria-label={t("tab_accusation")}
      dir={isAr ? "rtl" : "ltr"}
    >
      <div className="flex-1 overflow-y-auto noir-scroll-contain p-5 pb-28">
      {/* ── Warning header ─────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5 mb-5 relative overflow-hidden"
        style={{ background: "rgba(224,48,76,0.045)", border: "1px solid rgba(224,48,76,0.22)" }}
      >
        {/* Top red accent bar */}
        <div style={{
          position: "absolute", top: 0, [isAr ? "right" : "left"]: 20,
          width: "40%", height: 2,
          background: `linear-gradient(${isAr ? "270deg" : "90deg"}, #E0304C, #E0304C55, transparent)`,
        }} />

        <div className="flex items-center gap-2.5 mb-2.5">
          <motion.span
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ fontSize: 18, filter: "drop-shadow(0 0 8px rgba(224,48,76,0.55))" }}
          >⚖️</motion.span>
          <h2 className="font-bold" style={{ color: "#F0EBE2", fontSize: 17, textAlign: isAr ? "right" : "left" }}>
            {t("acc_title")}
          </h2>
        </div>

        <p className="leading-relaxed" style={{ color: "#8A8680", fontSize: 12.5, lineHeight: 1.7, textAlign: isAr ? "right" : "left" }}>
          {isAr ? (
            <>
              اختر المتهم والدافع والوسيلة والمكان والدليل القاطع. الاتهام الخاطئ يكلفك{" "}
              <span className="font-mono font-bold" style={{ color: "#E0304C" }}>{penalty}</span>{" "}
              نقطة. المحاولات المتبقية:{" "}
              <span className="font-mono font-black" style={{ color: accusationsRemaining <= 1 ? "#E0304C" : "#D4944A" }}>
                {accusationsRemaining}
              </span>
            </>
          ) : (
            <>
              Select culprit, motive, weapon, scene, and decisive clue. Wrong accusation costs{" "}
              <span className="font-mono font-bold" style={{ color: "#E0304C" }}>{penalty}</span>{" "}
              pts. Attempts remaining:{" "}
              <span className="font-mono font-black" style={{ color: accusationsRemaining <= 1 ? "#E0304C" : "#D4944A" }}>
                {accusationsRemaining}
              </span>
            </>
          )}
        </p>
      </div>

      {/* ── Form fields ─────────────────────────────────────────────── */}
      <div className="space-y-4">
        {(
          [
            { id: "acc-suspect",  label: t("acc_suspect"),  value: accSuspect,  onChange: setAccSuspect,  placeholder: t("acc_choose_suspect"),
              options: (accusationOptions?.suspects ?? []).map((s) => ({ value: s.id, label: s.display_name })) },
            { id: "acc-motive",   label: t("acc_motive"),   value: accMotive,   onChange: setAccMotive,   placeholder: t("acc_choose_motive"),
              options: (accusationOptions?.motives ?? []).map((m) => ({ value: m.id, label: translateMotive(m.id, m.text) })) },
            { id: "acc-method",   label: t("acc_method"),   value: accMethod,   onChange: setAccMethod,   placeholder: t("acc_choose_method"),
              options: (accusationOptions?.methods ?? []).map((m) => ({ value: m.id, label: translateMethod(m.id, m.text) })) },
            { id: "acc-location", label: t("acc_location"), value: accLocation, onChange: setAccLocation, placeholder: t("acc_choose_location"),
              options: (accusationOptions?.locations ?? []).map((l) => ({ value: l.id, label: translateLocation(l.id, l.text) })) },
            { id: "acc-evidence", label: t("acc_evidence"), value: accEvidence, onChange: setAccEvidence, placeholder: t("acc_choose_evidence"),
              options: collectedEvidence.map((e) => ({ value: e.id, label: `◆ ${translateEvidenceTitle(e.id, e.title)}` })) },
          ] as const
        ).map((field) => (
          <div key={field.id}>
            <label
              htmlFor={field.id}
              className="block mb-1.5 font-mono font-bold"
              style={{ color: "rgba(212,148,74,0.72)", fontSize: 9.5, letterSpacing: "0.12em", textAlign: isAr ? "right" : "left" }}
            >
              {field.label}
            </label>
            <div className="relative">
              <select
                id={field.id}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                style={getSelectStyle(isAr)}
                onFocus={(e) => { e.target.style.borderColor = "rgba(212,148,74,0.45)"; e.target.style.boxShadow = "0 0 0 3px rgba(212,148,74,0.07)"; }}
                onBlur={(e) => { e.target.style.borderColor = "rgba(212,148,74,0.18)"; e.target.style.boxShadow = "none"; }}
              >
                <option value="" style={{ background: "#0C0C14", color: "#706860" }}>{field.placeholder}</option>
                {field.options.map((opt) => (
                  <option key={opt.value} value={opt.value} style={{ background: "#0C0C14", color: "#E8E4DC" }}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {/* Selected indicator dot */}
              {field.value && (
                <div style={{
                  position: "absolute", top: "50%", transform: "translateY(-50%)",
                  [isAr ? "right" : "left"]: 14,
                  width: 5, height: 5, borderRadius: "50%",
                  background: "#D4944A",
                  boxShadow: "0 0 6px rgba(212,148,74,0.55)",
                  pointerEvents: "none",
                }} />
              )}
            </div>
          </div>
        ))}
      </div>
      </div>

      {/* ── Sticky Submit Footer ─────────────────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 p-4 pt-10"
        style={{
          background: "linear-gradient(to top, rgba(4,4,8,0.98) 65%, transparent 100%)",
          pointerEvents: "none",
        }}
      >
        <motion.button
          whileHover={{ boxShadow: "0 8px 36px rgba(224,48,76,0.32)", y: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={handleSubmit}
          className="w-full font-bold rounded-2xl relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(224,48,76,0.14) 0%, rgba(4,4,8,0.95) 100%)",
            border: "1.5px solid rgba(224,48,76,0.50)",
            color: "#FF4D6A",
            padding: "16px 0",
            fontSize: 13.5,
            cursor: "pointer",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            pointerEvents: "auto",
            transition: "box-shadow 0.28s ease",
          }}
        >
          <motion.div
            animate={{ x: ["-130%", "130%"] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            style={{
              position: "absolute", inset: 0,
              background: "linear-gradient(90deg, transparent 20%, rgba(224,48,76,0.08) 50%, transparent 80%)",
              pointerEvents: "none",
            }}
          />
          <span style={{ position: "relative", zIndex: 1 }}>{t("acc_submit")}</span>
        </motion.button>
      </div>
    </motion.div>
  );
}
