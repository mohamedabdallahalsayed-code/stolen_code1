"use client";

import React, { useState, useCallback } from "react";
import { motion } from "motion/react";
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

const FILTER_DEFS: { id: EvidenceFilter; labelKey: TranslationKey }[] = [
  { id: "all",             labelKey: "filter_all"             },
  { id: "document",        labelKey: "filter_document"        },
  { id: "digital_device",  labelKey: "filter_digital_device"  },
  { id: "physical_object", labelKey: "filter_physical_object" },
  { id: "video",           labelKey: "filter_video"           },
];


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
      if (n.has(id)) n.delete(id);
      else n.add(id);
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex-1 flex flex-col overflow-hidden"
      role="tabpanel"
      aria-label={t("tab_notebook")}
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Filter bar */}
      <div
        className="flex-shrink-0 flex gap-2 px-4 py-3 overflow-x-auto flex-nowrap"
        style={{
          scrollbarWidth: "none",
          WebkitOverflowScrolling: "touch",
          borderBottom: "1px solid var(--noir-divider, rgba(255,255,255,0.06))",
          whiteSpace: "nowrap",
        }}
        role="group"
        aria-label={isAr ? "تصفية الأدلة" : "Filter evidence"}
      >
        {FILTER_DEFS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => { playClick(); setFilter(f.id); }}
              className="flex-shrink-0 font-semibold transition-transform active:scale-95"
              style={{
                height: 44,
                padding: "0 16px",
                borderRadius: 999,
                border: active
                  ? "1.5px solid #D4944A"
                  : "1px solid var(--noir-divider-strong, rgba(255,255,255,0.12))",
                background: active
                  ? "rgba(245,166,35,0.15)"
                  : "var(--noir-ghost, rgba(255,255,255,0.04))",
                color: active ? "var(--noir-accent, #D4944A)" : "var(--noir-text-muted, #9CA3AF)",
                fontSize: 13,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
              aria-pressed={active}
            >
              {t(f.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Search bar */}
      <div className="flex-shrink-0 px-4 py-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isAr ? "🔍 ابحث في الأدلة..." : "🔍 Search evidence..."}
          style={{
            width: "100%",
            height: 40,
            borderRadius: 10,
            border: "1px solid var(--noir-border, rgba(245,166,35,0.2))",
            background: "var(--noir-ghost, rgba(255,255,255,0.03))",
            color: "var(--noir-text, #F3F4F6)",
            fontSize: 13,
            padding: "0 14px",
            fontFamily: "inherit",
            outline: "none",
          }}
          dir={isAr ? "rtl" : "ltr"}
        />
      </div>

      {/* Scrollable card list */}
      <div className="flex-1 overflow-y-auto noir-scroll-contain p-4 pt-2">
        <p
          className="font-mono mb-3 px-1"
          style={{
            color: "var(--noir-text-muted, #6B7280)",
            fontSize: 10,
            letterSpacing: "0.08em",
            textAlign: isAr ? "right" : "left",
          }}
        >
          {collectedIds.size} / {evidence?.length ?? 0} {t("evidence_found_title")}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((ev) => {
            const collected = collectedIds.has(ev.id);
            const expanded = expandedIds.has(ev.id);

            const handleClick = () => {
              playClick();
              if (!collected) {
                onExamineLockedEvidence(ev);
              } else {
                // Open inspector via parent OR expand inline
                onSelectEvidence(ev);
              }
            };

            const handleKeyboardExpand = (e: React.MouseEvent) => {
              if (collected) {
                e.stopPropagation();
                toggleExpand(ev.id);
              }
            };

            return (
              <motion.button
                key={ev.id}
                whileTap={collected ? { scale: 0.98 } : {}}
                onClick={collected ? handleKeyboardExpand : handleClick}
                onDoubleClick={() => collected && onSelectEvidence(ev)}
                className="rounded-xl p-4 text-left"
                style={{
                  background: collected
                    ? "var(--noir-surface-solid, #1A1815)"
                    : "var(--noir-surface-alt-solid, #12100E)",
                  border: `1px solid ${
                    collected ? ev.board_pin_color + "55" : "rgba(255,255,255,0.08)"
                  }`,
                  cursor: "pointer",
                  opacity: collected ? 1 : 0.8,
                  transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
                  textAlign: isAr ? "right" : "left",
                }}
                aria-expanded={collected ? expanded : undefined}
              >
                <div
                  className={`flex items-start justify-between gap-2 mb-1.5 ${
                    isAr ? "flex-row" : "flex-row-reverse"
                  }`}
                >
                  <span className="flex items-center justify-center" style={{ width: 24, height: 24 }} aria-hidden="true">
                    {collected ? <EvidenceTypeIcon type={ev.type} size={18} className="text-amber-400/80" /> : <span style={{ fontSize: 16 }}>🔒</span>}
                  </span>
                  <div className="flex-1" style={{ textAlign: isAr ? "right" : "left" }}>
                    <h3
                      className="font-semibold leading-tight"
                      style={{
                      color: collected
                        ? "var(--noir-text, #F3F4F6)"
                        : "var(--noir-text-secondary, #B8B4AE)",
                      fontSize: 13,
                        textAlign: isAr ? "right" : "left",
                      }}
                    >
                      {collected
                        ? translateEvidenceTitle(ev.id, ev.title)
                        : t("evidence_unknown")}
                    </h3>
                  </div>
                </div>

                {collected ? (
                  <>
                    <p
                      className="leading-relaxed"
                      style={{
                        color: "var(--noir-text-secondary, #9CA3AF)",
                        fontSize: 12,
                        lineHeight: 1.6,
                        textAlign: isAr ? "right" : "left",
                      }}
                    >
                      {expanded
                        ? translateEvidenceFullDesc(ev.id, ev.full_desc ?? ev.short_desc)
                        : translateEvidenceShortDesc(ev.id, ev.short_desc)}
                    </p>
                    {expanded && ev.found_at_location && (
                      <p
                        className="mt-2"
                        style={{
                          color: "var(--noir-text-muted, #6B7280)",
                          fontSize: 11,
                          textAlign: isAr ? "right" : "left",
                        }}
                      >
                        📍 {translateEvidenceLocation(ev.id, ev.found_at_location)}
                      </p>
                    )}
                    {expanded && ev.story_timestamp && (
                      <p
                        className="mt-1"
                        style={{
                          color: "var(--noir-text-muted, #6B7280)",
                          fontSize: 10,
                          fontVariantNumeric: "tabular-nums",
                          textAlign: isAr ? "right" : "left",
                        }}
                      >
                        ⏱ {formatTimestamp(ev.story_timestamp)}
                      </p>
                    )}
                    <p
                      className="mt-2 font-mono"
                      style={{
                        color: "var(--noir-text-muted, #4B5563)",
                        fontSize: 9,
                        textAlign: isAr ? "right" : "left",
                      }}
                    >
                      {expanded ? t("evidence_press_collapse") : t("evidence_press_details")}
                    </p>
                  </>
                ) : (
                  <p
                    className="leading-relaxed"
                    style={{
                      color: "var(--noir-text-muted, #6B7280)",
                      fontSize: 11,
                      lineHeight: 1.6,
                      textAlign: isAr ? "right" : "left",
                    }}
                  >
                    🔍{" "}
                    {isAr
                      ? (ev.unlock_condition?.description ?? "استمر في التحقيق لكشف هذا الدليل")
                      : t("evidence_unknown_desc")}
                  </p>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
