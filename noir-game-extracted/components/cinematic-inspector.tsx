"use client";

import React from "react";
import { motion } from "motion/react";
import { useSettings } from "@/app/context/SettingsContext";
import {
  type EvidenceItem,
  formatTimestamp,
} from "@/lib/game-types";
import { EvidenceTypeIcon } from "@/lib/type-icons";

// ─── Local Push Pin ───
function PushPin({ color, size = 20 }: { color: string; size?: number }) {
  const r = size / 2;
  return (
    <div className="push-pin" style={{ width: size, height: size * 1.3 }} aria-hidden="true">
      <div className="push-pin-head" style={{ width: r * 2, height: r * 2 }} />
      <div className="push-pin-shadow" style={{ width: r * 1.6, height: r * 0.4, bottom: -3 }} />
      <div style={{
        position: "absolute",
        zIndex: 1,
        width: 2,
        height: size * 1.3 - r - 6,
        bottom: 2,
        left: "50%",
        marginLeft: -1,
        background: `linear-gradient(to top, ${color}cc, ${color}66)`,
        borderRadius: 1,
      }} />
    </div>
  );
}

// ─── Cinematic Inspector Overlay Component ───
interface CinematicInspectorOverlayProps {
  item: EvidenceItem;
  onClose: () => void;
  currentLanguage: "ar" | "en";
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceFullDesc: (id: string, fallback: string) => string;
  translateEvidenceLocation?: (id: string, fallback: string) => string;
}

export default function CinematicInspectorOverlay({
  item,
  onClose,
  currentLanguage,
  translateEvidenceTitle,
  translateEvidenceFullDesc,
  translateEvidenceLocation,
}: CinematicInspectorOverlayProps) {
  const { playClick } = useSettings();
  const isAr = currentLanguage === "ar";
  const titleText = translateEvidenceTitle(item.id, item.title);
  const descText = translateEvidenceFullDesc(item.id, item.full_desc ?? item.short_desc);
  const locationText = item.found_at_location 
    ? (translateEvidenceLocation ? translateEvidenceLocation(item.id, item.found_at_location) : item.found_at_location)
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 overflow-y-auto"
      style={{ touchAction: "auto", background: "rgba(0,0,0,0.85)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cinematic-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
        className="relative w-full max-w-lg rounded-2xl border flex flex-col max-h-[85vh]"
        style={{
          background: "linear-gradient(180deg, var(--noir-bg-alt, #16110D) 0%, var(--noir-bg, #0E0906) 100%)",
          borderColor: "var(--noir-border, rgba(245,166,35,0.2))",
          willChange: "transform, opacity",
        }}
      >
        {/* Retro Header Accent */}
        <div 
          className="px-5 py-3 rounded-t-2xl flex items-center justify-between border-b"
          style={{ borderColor: "var(--noir-border, rgba(245,166,35,0.12))", background: "var(--noir-ghost, rgba(0,0,0,0.2))" }}
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-amber-500/60 font-bold uppercase tracking-wider">
              {isAr ? "دليل مجمّع // ملف" : "COLLECTED CLUE // FILE"} #{item.id.replace("ev_", "")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] text-zinc-500 font-bold select-none">
              {item.type.toUpperCase()}
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </div>
        </div>

        {/* Scrollable Content Pane */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6" dir={isAr ? "rtl" : "ltr"}>
          {/* Main Visual Cue Pin and Type badge */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500/5 border border-amber-500/15">
                <span className="flex items-center justify-center" aria-hidden="true">
                  <EvidenceTypeIcon type={item.type} size={24} className="text-amber-400/80" />
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-500">
                  {isAr ? "النوع" : "CLASSIFICATION"}
                </span>
                <span className="text-xs text-amber-500/80 font-bold font-mono">
                  {item.type.toUpperCase()}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 font-mono">PIN:</span>
              <PushPin color={item.board_pin_color} size={22} />
            </div>
          </div>

          {/* Title Area - Typewritten */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono tracking-widest text-amber-500/40 block">
              {isAr ? "عنوان الإثبات" : "CLUE DESIGNATION"}
            </span>
            <h2
              id="cinematic-title"
              className="font-bold tracking-tight text-xl md:text-2xl"
              style={{ color: "var(--noir-text, #2C1D11)", fontFamily: "var(--font-cairo), system-ui, sans-serif" }}
              dir={isAr ? "rtl" : "ltr"}
            >
              {titleText}
            </h2>
          </div>

          {/* Full description details */}
          <div className="space-y-1.5 pt-2 border-t border-white/5">
            <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 block">
              {isAr ? "سجل التحقيق والتحليل" : "INVESTIGATION DOSSIER & LOG"}
            </span>
            <p 
              className="leading-relaxed text-sm md:text-base font-normal"
              style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontFamily: "var(--font-cairo), system-ui, sans-serif" }}
              dir={isAr ? "rtl" : "ltr"}
            >
              {descText}
            </p>
          </div>

          {/* Location & Time metadata */}
          <div className="pt-4 space-y-2 border-t border-white/5 font-mono text-xs">
            {locationText && (
              <div className="flex items-center gap-2 text-zinc-400">
                <span className="text-amber-500/60 font-bold select-none">📍</span>
                <span className="text-zinc-500 uppercase tracking-wider text-[10px] mr-1">
                  {isAr ? "موقع العثور:" : "LOCATION:"}
                </span>
                <span className="text-zinc-300">{locationText}</span>
              </div>
            )}

            {item.story_timestamp && (
              <div className="flex items-center gap-2 text-zinc-400">
                <span className="text-amber-500/60 font-bold select-none">⏱</span>
                <span className="text-zinc-500 uppercase tracking-wider text-[10px] mr-1">
                  {isAr ? "التوقيت المقدر:" : "EST. TIME:"}
                </span>
                <span className="text-zinc-300 font-mono tracking-wide">
                  {formatTimestamp(item.story_timestamp)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer controls with 48px+ hit-area close button tailored for mobile thumbs */}
        <div 
          className="p-5 md:p-6 border-t flex flex-col gap-3 rounded-b-2xl bg-black/40"
          style={{ borderColor: "var(--noir-border, rgba(245,166,35,0.12))" }}
        >
          <button
            onClick={() => {
              playClick();
              onClose();
            }}
            className="w-full text-center font-bold tracking-widest uppercase flex items-center justify-center gap-2"
            style={{
              height: 52,
              background: "linear-gradient(135deg, #E57C04 0%, #D4944A 100%)",
              color: "var(--noir-text-on-dark, #111310)",
              borderRadius: 12,
              fontSize: 13,
              cursor: "pointer",
            }}
            aria-label={isAr ? "إغلاق نافذة التفاصيل" : "Close detailed view"}
          >
            <span>{isAr ? "إغلاق الملف" : "CLOSE DOSSIER"}</span>
            <span className="text-sm">✕</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
