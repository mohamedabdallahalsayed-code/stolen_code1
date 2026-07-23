"use client";

import dynamic from "next/dynamic";
import React, { useState, useCallback, useEffect } from "react";
import { getSelectedCaseId, setSelectedCaseId } from "@/lib/case-state-manager";

const CaseSelectScreen = dynamic(
  () => import("@/components/case-select-screen"),
  { ssr: false }
);

const InvestigationDashboard = dynamic(
  () => import("@/components/investigation-dashboard"),
  { ssr: false }
);

export default function ClientDashboard() {
  // null = show case select, string = show investigation for that case
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [hydrationFailed, setHydrationFailed] = useState(false);

  // Restore last selected case on mount (if any)
  useEffect(() => {
    try {
      const saved = getSelectedCaseId();
      setActiveCaseId(saved);
    } catch {
      // localStorage may be corrupted
    }
    setHydrated(true);
  }, []);

  // Safety timeout: if hydration never completes, show fallback
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hydrated) setHydrationFailed(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [hydrated]);

  const handleCaseSelect = useCallback((caseId: string) => {
    setSelectedCaseId(caseId);
    setActiveCaseId(caseId);
  }, []);

  const handleExitToSelect = useCallback(() => {
    setSelectedCaseId(null);
    setActiveCaseId(null);
  }, []);

  // Prevent flash of wrong screen during hydration
  if (!hydrated) {
    if (hydrationFailed) {
      return (
        <div
          style={{
            minHeight: "100dvh",
            background: "#0D0D0D",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            padding: 24,
            fontFamily: "var(--font-cairo), 'Cairo', system-ui, sans-serif",
          }}
        >
          <span style={{ fontSize: 40 }}>🕵️</span>
          <p style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center" }}>
            تعذر تحميل اللعبة. حاول تحديث الصفحة.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "12px 32px",
              borderRadius: 12,
              border: "1px solid rgba(212,148,74,0.4)",
              background: "rgba(212,148,74,0.1)",
              color: "#D4944A",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            🔄 تحديث
          </button>
        </div>
      );
    }
    return (
      <div
        style={{
          minHeight: "100dvh",
          background: "#0D0D0D",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ color: "#D4944A", fontFamily: "monospace", fontSize: 12 }}>
          LOADING…
        </span>
      </div>
    );
  }

  if (!activeCaseId) {
    return <CaseSelectScreen onCaseSelect={handleCaseSelect} />;
  }

  return (
    <InvestigationDashboard
      caseId={activeCaseId}
      onExitToSelect={handleExitToSelect}
    />
  );
}
