"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { type EvidenceItem, formatTimestamp } from "@/lib/game-types";
import { EvidenceTypeIcon } from "@/lib/type-icons";
import { type TranslationFn, type TranslationKey } from "@/app/context/SettingsContext";

type EvidenceFilter = "all" | "document" | "digital_device" | "physical_object" | "video";

interface EvidenceNotebookProps {
  evidence: EvidenceItem[];
  collectedIds: Set<string>;
  currentLanguage: "ar" | "en";
  t: TranslationFn;
  playClick: () => void;
  onExamineLockedEvidence: (ev: EvidenceItem) => void;
  onSelectEvidence: (ev: EvidenceItem) => void;
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceShortDesc: (id: string, fallback: string) => string;
  translateEvidenceFullDesc: (id: string, fallback: string) => string;
  translateEvidenceLocation: (id: string, fallback: string) => string;
}

const FILTER_DEFS: { id: EvidenceFilter; labelKey: TranslationKey; icon: string }[] = [
  { id: "all",             labelKey: "filter_all",             icon: "◈" },
  { id: "document",        labelKey: "filter_document",        icon: "📄" },
  { id: "digital_device",  labelKey: "filter_digital_device",  icon: "💾" },
  { id: "physical_object", labelKey: "filter_physical_object", icon: "🔬" },
  { id: "video",           labelKey: "filter_video",           icon: "🎞" },
];

// Evidence type colour map
const TYPE_COLORS: Record<string, string> = {
  document:        "#D4944A",
  digital_device:  "#2ABAC8",
  physical_object: "#A855C8",
  video:           "#E0304C",
};

export default function EvidenceNotebook({
  evidence,
  collectedIds,
  currentLanguage,
  t,
  playClick,
  onExamineLockedEvidence,
  onSelectEvidence,
  translateEvidenceTitle,
  translateEvidenceShortDesc,
  translateEvidenceFullDesc,
  translateEvidenceLocation,
}: EvidenceNotebookProps) {
  const isAr = currentLanguage === "ar";
  const [filter, setFilter] = useState<EvidenceFilter>("all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }, []);

  const filtered = (filter === "all" ? evidence : evidence.filter((ev) => ev.type === filter)).filter((ev) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const title = (currentLanguage === "en" ? ev.title_en : ev.title).toLowerCase();
    const desc = ev.short_desc.toLowerCase();
    return title.includes(q) || desc.includes(q);
  });

  const collectedCount = evidence.filter((e) => collectedIds.has(e.id)).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col overflow-hidden"
      role="tabpanel"
      aria-label={t("tab_notebook")}
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* ── Filter bar ──────────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 flex gap-2 px-4 py-3 overflow-x-auto flex-nowrap"
        style={{
          scrollbarWidth: "none", WebkitOverflowScrolling: "touch",
          borderBottom: "1px solid rgba(255,255,255,0.04)",
          whiteSpace: "nowrap",
        }}
        role="group"
        aria-label={isAr ? "تصفية الأدلة" : "Filter evidence"}
      >
        {FILTER_DEFS.map((f) => {
          const active = filter === f.id;
          return (
            <motion.button
              key={f.id}
              whileTap={{ scale: 0.93 }}
              onClick={() => { playClick(); setFilter(f.id); }}
              className="flex-shrink-0 font-mono font-bold flex items-center gap-1.5"
              style={{
                height: 36, padding: "0 14px", borderRadius: 999,
                border: active ? "1.5px solid rgba(212,148,74,0.55)" : "1px solid rgba(255,255,255,0.07)",
                background: active ? "rgba(212,148,74,0.10)" : "rgba(255,255,255,0.025)",
                color: active ? "#D4944A" : "rgba(176,172,164,0.42)",
                fontSize: 11, cursor: "pointer", whiteSpace: "nowrap",
                boxShadow: active ? "0 0 14px rgba(212,148,74,0.12)" : "none",
                transition: "all 0.22s ease",
              }}
              aria-pressed={active}
            >
              <span style={{ fontSize: 11 }}>{f.icon}</span>
              {t(f.labelKey)}
            </motion.button>
          );
        })}
      </div>

      {/* ── Search bar ──────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-4 py-2">
        <div className="relative">
          <svg
            width="13" height="13" viewBox="0 0 13 13" fill="none"
            className="absolute top-1/2 pointer-events-none"
            style={{ [isAr ? "right" : "left"]: 12, transform: "translateY(-50%)" }}
            aria-hidden="true"
          >
            <circle cx="5.5" cy="5.5" r="4.5" stroke="rgba(212,148,74,0.45)" strokeWidth="1.2"/>
            <path d="M9 9l2.5 2.5" stroke="rgba(212,148,74,0.45)" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? "البحث في الأدلة..." : "Search evidence..."}
            style={{
              width: "100%", height: 38, borderRadius: 12,
              border: "1px solid rgba(212,148,74,0.15)",
              background: "rgba(255,255,255,0.025)",
              color: "#F0EBE2", fontSize: 12.5,
              paddingLeft: isAr ? 14 : 34, paddingRight: isAr ? 34 : 14,
              fontFamily: "inherit", outline: "none",
              transition: "border-color 0.22s ease",
            }}
            dir={isAr ? "rtl" : "ltr"}
            onFocus={(e) => (e.target.style.borderColor = "rgba(212,148,74,0.38)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(212,148,74,0.15)")}
          />
        </div>
      </div>

      {/* ── Card grid ───────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto noir-scroll-contain p-4 pt-2">
        {/* Collection counter */}
        <div className="flex items-center gap-3 mb-3 px-0.5">
          <p className="font-mono" style={{ color: "rgba(176,172,164,0.38)", fontSize: 9.5, letterSpacing: "0.08em", textAlign: isAr ? "right" : "left" }}>
            {collectedCount} / {evidence?.length ?? 0} {t("evidence_found_title")}
          </p>
          {/* Inline progress strip */}
          <div className="flex-1 rounded-full overflow-hidden" style={{ height: 2, background: "rgba(255,255,255,0.04)" }}>
            <motion.div
              animate={{ width: evidence.length > 0 ? `${(collectedCount / evidence.length) * 100}%` : "0%" }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              style={{ height: "100%", background: "linear-gradient(90deg, #D4944A, #EDAA5C)", borderRadius: 999 }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {filtered.map((ev, idx) => {
            const collected = collectedIds.has(ev.id);
            const expanded = expandedIds.has(ev.id);
            const typeColor = TYPE_COLORS[ev.type] ?? "#D4944A";

            const handleClick = () => {
              playClick();
              if (!collected) { onExamineLockedEvidence(ev); }
              else { toggleExpand(ev.id); }
            };

            return (
              <motion.button
                key={ev.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileTap={collected ? { scale: 0.985 } : {}}
                onClick={handleClick}
                onDoubleClick={() => collected && onSelectEvidence(ev)}
                className="rounded-2xl p-4 text-left relative overflow-hidden holo-shimmer"
                style={{
                  background: collected
                    ? `linear-gradient(148deg, ${typeColor}07 0%, rgba(6,6,10,0.96) 60%)`
                    : "rgba(255,255,255,0.01)",
                  border: `1px solid ${collected ? typeColor + "22" : "rgba(255,255,255,0.04)"}`,
                  cursor: "pointer",
                  opacity: collected ? 1 : 0.65,
                  transition: "box-shadow 0.28s ease, border-color 0.28s ease",
                  textAlign: isAr ? "right" : "left",
                  boxShadow: collected ? `0 4px 18px rgba(0,0,0,0.50)` : "none",
                }}
                aria-expanded={collected ? expanded : undefined}
              >
                {/* Left edge colour indicator (collected) */}
                {collected && (
                  <div style={{
                    position: "absolute", top: 0, bottom: 0,
                    [isAr ? "right" : "left"]: 0,
                    width: 2.5, borderRadius: isAr ? "0 12px 12px 0" : "12px 0 0 12px",
                    background: typeColor,
                    opacity: 0.65,
                  }} />
                )}

                {/* Main content row */}
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div
                    className="flex-shrink-0 flex items-center justify-center rounded-xl"
                    style={{
                      width: 36, height: 36,
                      background: collected ? `${typeColor}10` : "rgba(255,255,255,0.03)",
                      border: `1px solid ${collected ? typeColor + "25" : "rgba(255,255,255,0.06)"}`,
                    }}
                  >
                    {collected
                      ? <span style={{ color: typeColor, display: "flex", alignItems: "center" }}><EvidenceTypeIcon type={ev.type} size={18} className="text-amber-400/80" /></span>
                      : <span style={{ fontSize: 15 }}>🔒</span>
                    }
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Title row */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-tight" style={{ color: collected ? "#F0EBE2" : "#6B6860", fontSize: 13, textAlign: isAr ? "right" : "left" }}>
                        {collected ? translateEvidenceTitle(ev.id, ev.title) : t("evidence_unknown")}
                      </h3>
                      {collected && (
                        <motion.span
                          animate={expanded ? { rotate: 90 } : { rotate: 0 }}
                          transition={{ duration: 0.22 }}
                          style={{ color: typeColor, fontSize: 10, opacity: 0.65, flexShrink: 0, marginTop: 2 }}
                          aria-hidden="true"
                        >
                          ▶
                        </motion.span>
                      )}
                    </div>

                    {/* Short desc */}
                    {collected ? (
                      <AnimatePresence initial={false}>
                        <p className="leading-relaxed mt-1" style={{ color: "#8A8680", fontSize: 12, lineHeight: 1.6, textAlign: isAr ? "right" : "left" }}>
                          {expanded
                            ? translateEvidenceFullDesc(ev.id, ev.full_desc ?? ev.short_desc)
                            : translateEvidenceShortDesc(ev.id, ev.short_desc)}
                        </p>
                        {expanded && (ev.found_at_location || ev.story_timestamp) && (
                          <motion.div
                            key="meta"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-2 space-y-0.5"
                          >
                            {ev.found_at_location && (
                              <p style={{ color: "rgba(176,172,164,0.40)", fontSize: 10.5, textAlign: isAr ? "right" : "left" }}>
                                📍 {translateEvidenceLocation(ev.id, ev.found_at_location)}
                              </p>
                            )}
                            {ev.story_timestamp && (
                              <p style={{ color: "rgba(176,172,164,0.32)", fontSize: 9.5, fontVariantNumeric: "tabular-nums", textAlign: isAr ? "right" : "left" }}>
                                ◷ {formatTimestamp(ev.story_timestamp)}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    ) : (
                      <p className="leading-relaxed mt-1" style={{ color: "rgba(176,172,164,0.28)", fontSize: 11, lineHeight: 1.6, textAlign: isAr ? "right" : "left" }}>
                        {isAr
                          ? (ev.unlock_condition?.description ?? "استمر في التحقيق لكشف هذا الدليل")
                          : t("evidence_unknown_desc")}
                      </p>
                    )}

                    {/* Expand hint */}
                    {collected && (
                      <p className="font-mono mt-2" style={{ color: "rgba(176,172,164,0.22)", fontSize: 8.5, textAlign: isAr ? "right" : "left" }}>
                        {expanded ? t("evidence_press_collapse") : t("evidence_press_details")}
                      </p>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}

          {filtered.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-center py-12 rounded-2xl"
              style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)" }}
            >
              <p style={{ fontSize: 32, marginBottom: 10 }}>🗂</p>
              <p style={{ color: "rgba(176,172,164,0.38)", fontSize: 13 }}>
                {isAr ? "لا توجد أدلة بهذا التصفية" : "No evidence matches this filter"}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
