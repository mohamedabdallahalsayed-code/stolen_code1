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

const SELECT_STYLE: React.CSSProperties = {
  width: "100%",
  background: "var(--noir-bg-alt, #16100C)",
  border: "1px solid var(--noir-border, rgba(245,166,35,0.3))",
  color: "var(--noir-text-secondary, #E5E7EB)",
  borderRadius: 10,
  padding: "12px 14px",
  fontSize: 14,
  appearance: "none",
  touchAction: "manipulation",
  userSelect: "none",
  fontFamily: "inherit",
  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23D4944A' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 14px center",
  backgroundSize: "16px",
};

// Adjust background position for Arabic (RTL)
const getSelectStyle = (isAr: boolean) => ({
  ...SELECT_STYLE,
  backgroundPosition: isAr ? "left 14px center" : "right 14px center",
  padding: isAr ? "12px 14px 12px 36px" : "12px 36px 12px 14px",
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
      {/* Header warning card */}
      <div
        className="rounded-xl p-5 mb-5"
        style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.3)" }}
      >
        <h2
          className="font-bold mb-1"
          style={{
            color: "var(--noir-text, #F3F4F6)",
            fontSize: 18,
            textAlign: isAr ? "right" : "left",
          }}
        >
          {t("acc_title")}
        </h2>
        <p
          className="leading-relaxed"
          style={{
            color: "var(--noir-text-secondary, #9CA3AF)",
            fontSize: 12,
            lineHeight: 1.7,
            textAlign: isAr ? "right" : "left",
          }}
        >
          {isAr ? (
            <>
              اختر المتهم والدافع والوسيلة والمكان والدليل القاطع. الاتهام الخاطئ يكلفك{" "}
              <span className="font-mono" style={{ color: "#ef4444" }}>{penalty}</span>{" "}
              نقطة. المحاولات المتبقية:{" "}
              <span
                className="font-mono font-bold"
                style={{ color: accusationsRemaining <= 1 ? "#ef4444" : "var(--noir-accent, #D4944A)" }}
              >
                {accusationsRemaining}
              </span>
            </>
          ) : (
            <>
              Select the culprit, motive, weapon, scene, and decisive clue. A wrong accusation costs{" "}
              <span className="font-mono" style={{ color: "#ef4444" }}>{penalty}</span>{" "}
              points. Attempts remaining:{" "}
              <span
                className="font-mono font-bold"
                style={{ color: accusationsRemaining <= 1 ? "#ef4444" : "var(--noir-accent, #D4944A)" }}
              >
                {accusationsRemaining}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Form fields */}
      <div className="space-y-4">
        {/* Suspect */}
        <div>
          <label
            htmlFor="acc-suspect"
            className="block mb-1.5 font-semibold"
            style={{ color: "var(--noir-accent, #D4944A)", fontSize: 12, textAlign: isAr ? "right" : "left" }}
          >
            {t("acc_suspect")}
          </label>
          <select id="acc-suspect" value={accSuspect} onChange={(e) => setAccSuspect(e.target.value)} style={getSelectStyle(isAr)}>
            <option value="">{t("acc_choose_suspect")}</option>
            {(accusationOptions?.suspects ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.display_name}
              </option>
            ))}
          </select>
        </div>

        {/* Motive */}
        <div>
          <label
            htmlFor="acc-motive"
            className="block mb-1.5 font-semibold"
            style={{ color: "var(--noir-accent, #D4944A)", fontSize: 12, textAlign: isAr ? "right" : "left" }}
          >
            {t("acc_motive")}
          </label>
          <select id="acc-motive" value={accMotive} onChange={(e) => setAccMotive(e.target.value)} style={getSelectStyle(isAr)}>
            <option value="">{t("acc_choose_motive")}</option>
            {(accusationOptions?.motives ?? []).map((m) => (
              <option key={m.id} value={m.id}>{translateMotive(m.id, m.text)}</option>
            ))}
          </select>
        </div>

        {/* Method */}
        <div>
          <label
            htmlFor="acc-method"
            className="block mb-1.5 font-semibold"
            style={{ color: "var(--noir-accent, #D4944A)", fontSize: 12, textAlign: isAr ? "right" : "left" }}
          >
            {t("acc_method")}
          </label>
          <select id="acc-method" value={accMethod} onChange={(e) => setAccMethod(e.target.value)} style={getSelectStyle(isAr)}>
            <option value="">{t("acc_choose_method")}</option>
            {(accusationOptions?.methods ?? []).map((m) => (
              <option key={m.id} value={m.id}>{translateMethod(m.id, m.text)}</option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div>
          <label
            htmlFor="acc-location"
            className="block mb-1.5 font-semibold"
            style={{ color: "var(--noir-accent, #D4944A)", fontSize: 12, textAlign: isAr ? "right" : "left" }}
          >
            {t("acc_location")}
          </label>
          <select id="acc-location" value={accLocation} onChange={(e) => setAccLocation(e.target.value)} style={getSelectStyle(isAr)}>
            <option value="">{t("acc_choose_location")}</option>
            {(accusationOptions?.locations ?? []).map((l) => (
              <option key={l.id} value={l.id}>{translateLocation(l.id, l.text)}</option>
            ))}
          </select>
        </div>

        {/* Decisive evidence */}
        <div>
          <label
            htmlFor="acc-evidence"
            className="block mb-1.5 font-semibold"
            style={{ color: "var(--noir-accent, #D4944A)", fontSize: 12, textAlign: isAr ? "right" : "left" }}
          >
            {t("acc_evidence")}
          </label>
          <select id="acc-evidence" value={accEvidence} onChange={(e) => setAccEvidence(e.target.value)} style={getSelectStyle(isAr)}>
            <option value="">{t("acc_choose_evidence")}</option>
            {collectedEvidence.map((e) => (
              <option key={e.id} value={e.id}>
                ◆ {translateEvidenceTitle(e.id, e.title)}
              </option>
            ))}
          </select>
        </div>

        </div>
      </div>

      {/* Sticky Submit Footer */}
      <div 
        className="absolute bottom-0 left-0 right-0 p-4 pt-10"
        style={{
          background: "linear-gradient(to top, var(--noir-bg, #111310) 65%, transparent 100%)",
          pointerEvents: "none",
        }}
      >
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSubmit}
          className="w-full font-bold shadow-lg"
          style={{
            background:
              "linear-gradient(135deg,var(--noir-btn-dark-bg, #2c0a0a),var(--noir-btn-dark-hover, #450e0e))",
            border: "1px solid #ef4444",
            color: "#fca5a5",
            borderRadius: 10,
            padding: "16px 0",
            fontSize: 15,
            cursor: "pointer",
            letterSpacing: "0.03em",
            pointerEvents: "auto",
          }}
        >
          {t("acc_submit")}
        </motion.button>
      </div>
    </motion.div>
  );
}
