"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSettings } from "@/app/context/SettingsContext";
import {
  type EvidenceItem,
  type Connection,
  type RevealPayload,
  pairKey,
  formatTimestamp,
} from "@/lib/game-types";
import { EvidenceTypeIcon as LucidTypeIcon, REVEAL_TYPE_ICONS } from "@/lib/type-icons";

// ─── Local UI types ──────────────────────────────────────────────────────────

interface ToastData {
  id: string;
  ui_message: string;
  score_bonus: number;
  reveal_type: Connection["reveal_type"];
  sfx_key: RevealPayload["sfx_key"];
  exiting: boolean;
}

interface NodePosition {
  x: number;
  y: number;
}

const SFX_INTENSITY: Record<RevealPayload["sfx_key"], number> = {
  reveal_low: 1,
  reveal_medium: 2,
  reveal_high: 3,
  reveal_critical: 4,
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const PushPin = React.memo(function PushPin({ color, size = 18 }: { color: string; size?: number }) {
  const r = size / 2;
  const pinH = size * 1.3;
  const highlightSize = r * 0.35;
  return (
    <div className="push-pin" style={{ width: size, height: pinH }} aria-hidden="true">
      <div
        className="push-pin-head"
        style={{
          width: r * 2,
          height: r * 2,
        }}
      />
      <div
        className="push-pin-shadow"
        style={{
          width: r * 1.6,
          height: r * 0.4,
          bottom: -3,
        }}
      />
      <div style={{
        position: "absolute",
        zIndex: 1,
        width: 2,
        height: pinH - r - 6,
        bottom: 2,
        left: "50%",
        marginLeft: -1,
        background: `linear-gradient(to top, ${color}cc, ${color}66)`,
        borderRadius: 1,
      }} />
    </div>
  );
});

const EvidenceTypeIcon = React.memo(function EvidenceTypeIcon({ type, size = 14 }: { type: string; size?: number }) {
  return <LucidTypeIcon type={type} size={size} className="text-amber-400/80" />;
});

// ─── Toast Notification ───────────────────────────────────────────────────────

const Toast = React.memo(function Toast({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  const intensity = SFX_INTENSITY[toast.sfx_key];
  const glowColor =
    intensity >= 3 ? "rgba(239,68,68,0.5)" : intensity === 2 ? "rgba(245,158,11,0.4)" : "rgba(99,102,241,0.3)";

  return (
    <motion.div
      role="alert"
      aria-live="polite"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      style={{
        background: "var(--board-toast-bg)",
        borderLeft: "4px solid #D4944A",
        borderRadius: 8,
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        boxShadow: "var(--board-toast-shadow)",
        maxWidth: 340,
        width: "100%",
        pointerEvents: "auto",
        cursor: "pointer",
      }}
      onClick={onDismiss}
    >
      <span style={{ fontSize: 22 }} aria-hidden="true">
        {(() => { const Icon = REVEAL_TYPE_ICONS[toast.reveal_type]; return Icon ? <Icon size={22} className="text-amber-400" /> : "◈"; })()}
      </span>
      <div style={{ flex: 1, minWidth: 0 }} dir="rtl">
        <p
          className="text-right text-sm leading-relaxed"
          style={{ color: "var(--board-toast-text)", margin: 0, fontFamily: "inherit" }}
        >
          {toast.ui_message}
        </p>
      </div>
      <span
        style={{
          background: "rgba(34,197,94,0.2)",
          color: "#22c55e",
          border: "1px solid rgba(34,197,94,0.4)",
          borderRadius: 999,
          padding: "2px 10px",
          fontSize: 11,
          fontWeight: 700,
          whiteSpace: "nowrap",
          fontFamily: "monospace",
        }}
      >
        +{toast.score_bonus} pts
      </span>
    </motion.div>
  );
});

// ─── Evidence Detail Modal ────────────────────────────────────────────────────

interface ModalProps {
  item: EvidenceItem;
  allEvidence: EvidenceItem[];
  connectedPairs: Set<string>;
  onClose: () => void;
  onStartConnect: (id: string) => void;
  currentLanguage: "ar" | "en";
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceShortDesc: (id: string, fallback: string) => string;
  translateEvidenceFullDesc: (id: string, fallback: string) => string;
  translateEvidenceLocation: (id: string, fallback: string) => string;
}

const EvidenceDetailModal = React.memo(function EvidenceDetailModal({
  item,
  allEvidence,
  connectedPairs,
  onClose,
  onStartConnect,
  currentLanguage,
  translateEvidenceTitle,
  translateEvidenceShortDesc,
  translateEvidenceFullDesc,
  translateEvidenceLocation,
}: ModalProps) {
  const evMap = useMemo(() => new Map(allEvidence.map((e) => [e.id, e])), [allEvidence]);
  const { playClick } = useSettings();

  const isAr = currentLanguage === "ar";
  const titleText = translateEvidenceTitle(item.id, item.title);
  const descText = translateEvidenceFullDesc(item.id, item.full_desc ?? item.short_desc);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6"
      style={{ background: "rgba(0,0,0,0.6)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-dossier-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="relative w-full max-w-lg flex flex-col max-h-[90vh] paper-card"
        style={{
          boxShadow: "0 8px 40px rgba(0,0,0,0.5), 0 0 60px rgba(212,148,74,0.05)",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        {/* Desk lamp spotlight on modal */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: -40, left: '50%', marginLeft: -100,
            width: 200, height: 100,
            background: "radial-gradient(ellipse, rgba(217,119,6,0.04) 0%, transparent 70%)",
            filter: "blur(20px)",
          }}
        />

        {/* Dossier header */}
        <div
          className="px-5 py-3 flex items-center justify-between"
          style={{
            background: "var(--board-modal-header-bg)",
            borderBottom: "2px solid var(--board-modal-header-border)",
            position: "relative",
          }}
        >
          <div className="flex items-center gap-2">
            <PushPin color="#D97706" size={14} />
            <span
              className="font-mono font-bold tracking-widest uppercase"
              style={{ color: "var(--board-connect-text)", fontSize: 9 }}
            >
              {isAr ? "ملف تحقيق" : "CASE FILE"} #{item.id.replace("ev_", "")}
            </span>
          </div>
          <button
            onClick={() => { playClick(); onClose(); }}
            className="w-8 h-8 flex items-center justify-center"
            style={{ color: "var(--board-close-text)", opacity: 0.6 }}
            aria-label={isAr ? "إغلاق" : "Close"}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto noir-scroll-contain p-5 md:p-6 space-y-4" dir={isAr ? "rtl" : "ltr"}>
          {/* Classification badge */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="flex items-center justify-center w-10 h-10"
                style={{
                  background: "var(--board-card-unlocked)",
                  border: "1px solid var(--board-card-border)",
                }}
              >
                <span className="flex items-center justify-center" aria-hidden="true">
                  <LucidTypeIcon type={item.type} size={20} className="text-amber-400" />
                </span>
              </div>
              <div>
                <span className="text-[8px] uppercase font-mono tracking-widest block" style={{ color: "var(--board-muted-dark)" }}>
                  {isAr ? "التصنيف" : "CLASSIFICATION"}
                </span>
                <span className="text-[11px] font-bold font-mono tracking-wider" style={{ color: "var(--board-connect-text)" }}>
                  {item.type.replace("_", " / ").toUpperCase()}
                </span>
              </div>
            </div>
            <PushPin color={item.board_pin_color} size={18} />
          </div>

          {/* Evidence photo */}
          <div
            className="p-2"
            style={{
              background: "var(--board-card-unlocked)",
              border: "1px solid var(--board-card-border)",
            }}
          >
            <div
              className="flex items-center justify-center"
              style={{ height: 100, background: "var(--board-ghost)" }}
            >
              <span className="flex items-center justify-center select-none opacity-30" aria-hidden="true">
                <LucidTypeIcon type={item.type} size={48} className="text-amber-500/50" />
              </span>
            </div>
            <div className="mt-1 text-center">
              <span className="font-mono text-[7px] tracking-wider" style={{ color: "var(--board-muted)" }}>
                {isAr ? "صورة رقم " : "PHOTO #"}{item.id.replace("ev_", "")}
              </span>
            </div>
          </div>

          {/* Title */}
          <div>
            <span className="text-[8px] uppercase font-mono tracking-widest block" style={{ color: "var(--board-muted-dark)" }}>
              {isAr ? "عنوان الإثبات" : "EVIDENCE TITLE"}
            </span>
            <h2
              id="modal-dossier-title"
              className="font-bold tracking-tight text-lg"
              style={{ color: "var(--board-title)" }}
              dir={isAr ? "rtl" : "ltr"}
            >
              {titleText}
            </h2>
          </div>

          {/* Description */}
          <div className="pt-3" style={{ borderTop: "1px solid var(--board-tray-divider)" }}>
            <span className="text-[8px] uppercase font-mono tracking-widest block" style={{ color: "var(--board-muted-dark)" }}>
              {isAr ? "محضر التحقيق" : "INVESTIGATION REPORT"}
            </span>
            <p
              className="leading-relaxed text-sm mt-1"
              style={{ color: "var(--board-secondary)" }}
              dir={isAr ? "rtl" : "ltr"}
            >
              {descText}
            </p>
          </div>

          {/* Location + Time */}
          <div className="pt-3 space-y-1.5 font-mono text-[10px]" style={{ borderTop: "1px solid var(--board-tray-divider)" }}>
            {item.found_at_location && (
              <div className="flex items-center gap-2" style={{ color: "var(--board-muted)" }}>
                <span className="font-bold" style={{ color: item.board_pin_color }}>📍</span>
                <span className="uppercase tracking-wider text-[8px]" style={{ color: "var(--board-muted-dark)" }}>
                  {isAr ? "موقع العثور:" : "LOCATION:"}
                </span>
                <span style={{ color: "var(--board-secondary)" }}>{translateEvidenceLocation(item.id, item.found_at_location)}</span>
              </div>
            )}
            {item.story_timestamp && (
              <div className="flex items-center gap-2" style={{ color: "var(--board-muted)" }}>
                <span className="font-bold" style={{ color: item.board_pin_color }}>⏱</span>
                <span className="uppercase tracking-wider text-[8px]" style={{ color: "var(--board-muted-dark)" }}>
                  {isAr ? "التوقيت:" : "TIME:"}
                </span>
                <span style={{ color: "var(--board-secondary)" }}>
                  {formatTimestamp(item.story_timestamp)}
                </span>
              </div>
            )}
          </div>

          {/* Connections */}
          {item.connections.length > 0 && (
            <div className="pt-3" style={{ borderTop: "1px solid var(--board-tray-divider)" }}>
              <p
                className="font-mono mb-2"
                style={{ color: "var(--board-connect-text)", fontSize: 9, letterSpacing: "0.05em", textAlign: isAr ? "right" : "left" }}
                dir={isAr ? "rtl" : "ltr"}
              >
                {isAr ? "● روابط محتملة" : "● Potential Connections"}
              </p>
              <div className="space-y-1">
                {item.connections.map((conn, ci) => {
                  const target = evMap.get(conn.connects_to_id);
                  const made = connectedPairs.has(pairKey(item.id, conn.connects_to_id));
                  return (
                    <div
                      key={`${conn.connects_to_id}-${conn.id ?? ci}`}
                      className="flex items-center justify-between px-3 py-2"
                      style={{
                        background: "var(--board-ghost)",
                        border: "1px solid var(--board-card-border)",
                      }}
                    >
                      <span className="text-[10px]" style={{ color: made ? "#22c55e" : "var(--board-muted)" }}>
                        {made ? "✓" : "○"}
                      </span>
                      <div
                        dir={isAr ? "rtl" : "ltr"}
                        className="text-right flex-1 mx-2"
                        style={{ textAlign: isAr ? "right" : "left" }}
                      >
                        <span style={{ color: made ? "#22c55e" : "var(--board-muted)", fontSize: 10 }}>
                          {target && !target.is_locked
                            ? translateEvidenceTitle(target.id, target.title)
                            : isAr ? "؟؟؟ دليل مجهول" : "??? Unknown Evidence"}
                        </span>
                      </div>
                      <span style={{ fontSize: 11 }} aria-hidden="true">{(() => { const IC = REVEAL_TYPE_ICONS[conn.reveal_type]; return IC ? <IC size={14} className="text-amber-400" /> : "◈"; })()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="p-4 flex flex-col gap-2"
          style={{
            background: "var(--board-modal-footer-bg)",
            borderTop: "1px solid var(--board-modal-footer-border)",
          }}
        >
          <button
            onClick={() => { playClick(); onStartConnect(item.id); onClose(); }}
            className="w-full cyber-btn"
            style={{
              height: 44,
              cursor: "pointer",
              fontSize: 10,
              letterSpacing: "0.12em",
            }}
          >
            <span style={{ opacity: 0.7, fontSize: 14, marginRight: 6 }}>◈</span>
            <span>{isAr ? "ربط هذا الدليل" : "Link Evidence"}</span>
          </button>
          <button
            onClick={() => { playClick(); onClose(); }}
            className="w-full active:scale-95 flex items-center justify-center"
            style={{
              height: 38,
              background: "transparent",
              border: "1px solid color-mix(in srgb, var(--board-close-border) 40%, transparent)",
              color: "var(--board-close-text)",
              fontSize: 10,
              cursor: "pointer",
              opacity: 0.6,
            }}
          >
            {isAr ? "إغلاق الملف" : "Close File"}
          </button>
        </div>
      </motion.div>
    </div>
  );
});

// ─── Board Node ───────────────────────────────────────────────────────────────

interface NodeProps {
  item: EvidenceItem;
  isConnecting: boolean;
  isConnectingSource: boolean;
  isConnected: boolean;
  isRevealed: boolean;
  shake: boolean;
  isNew: boolean;
  onDragStart: (e: React.MouseEvent | React.TouchEvent, id: string) => void;
  onTap: (id: string) => void;
  onConnectTap: (id: string) => void;
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceShortDesc: (id: string, fallback: string) => string;
}

const BoardNode = React.memo(function BoardNode({
  item,
  isConnecting,
  isConnectingSource,
  isConnected,
  isRevealed,
  shake,
  isNew,
  onDragStart,
  onTap,
  onConnectTap,
  translateEvidenceTitle,
  translateEvidenceShortDesc,
}: NodeProps) {
  const { playClick } = useSettings();
  const [showConnectBtn, setShowConnectBtn] = useState(false);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (longPressRef.current) clearTimeout(longPressRef.current);
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (item.is_locked) return;
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
      tapStartRef.current = { x: clientX, y: clientY, time: Date.now() };
      isDraggingRef.current = false;
      longPressRef.current = setTimeout(() => setShowConnectBtn(true), 500);
      onDragStart(e, item.id);
    },
    [item.id, item.is_locked, onDragStart]
  );

  const handlePointerUp = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (longPressRef.current) clearTimeout(longPressRef.current);
      if (item.is_locked) return;
      const clientX = "changedTouches" in e ? e.changedTouches[0].clientX : e.clientX;
      const clientY = "changedTouches" in e ? e.changedTouches[0].clientY : e.clientY;
      if (tapStartRef.current) {
        const dx = Math.abs(clientX - tapStartRef.current.x);
        const dy = Math.abs(clientY - tapStartRef.current.y);
        const dt = Date.now() - tapStartRef.current.time;
        const wasTap = dx < 8 && dy < 8 && dt < 350;
        if (wasTap && !isDraggingRef.current) {
          playClick();
          if (isConnecting && !isConnectingSource) {
            onConnectTap(item.id);
          } else {
            onTap(item.id);
          }
        }
      }
      tapStartRef.current = null;
    },
    [item.id, item.is_locked, isConnecting, isConnectingSource, onTap, onConnectTap, playClick]
  );

  const nodeClass = [
    isNew ? "evidence-node-appear" : "",
    isRevealed ? "evidence-node-revealed" : "",
    shake ? "evidence-node-shake" : "",
    isConnecting && !isConnectingSource ? "evidence-connecting-pulse" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={`evidence-card-layer ${nodeClass}`}
      style={{
        width: 104,
        cursor: item.is_locked ? "not-allowed" : "grab",
        userSelect: "none",
        touchAction: "none",
        position: "relative",
      }}
      onMouseDown={handlePointerDown}
      onTouchStart={handlePointerDown}
      onMouseUp={handlePointerUp}
      onTouchEnd={handlePointerUp}
      onMouseEnter={() => !item.is_locked && setShowConnectBtn(true)}
      onMouseLeave={() => setShowConnectBtn(false)}
      role="button"
      tabIndex={item.is_locked ? -1 : 0}
      aria-label={item.title_en}
    >
      {/* Push pin on top */}
      <div className="flex justify-center mb-[-7px] relative z-10" style={{ transform: "translateZ(0)" }}>
        <PushPin color={item.board_pin_color} size={17} />
      </div>

      {/* Paper card */}
      <div
        className="paper-card evidence-card-layer"
        style={{
          borderRadius: 3,
          padding: "6px 7px 6px",
          boxShadow: isConnectingSource
            ? `inset 0 0 0 1.5px ${item.board_pin_color}, 0 2px 8px rgba(0,0,0,0.2)`
            : isConnected
            ? "inset 0 0 0 1.5px rgba(34,197,94,0.35), 0 2px 8px rgba(0,0,0,0.15)"
            : "0 2px 8px rgba(0,0,0,0.15)",
          opacity: item.is_locked ? 0.5 : 1,
        }}
      >
        {/* Fold corner */}
        <div className="paper-fold" />

        {/* Confidential stamp */}
        <span className="paper-stamp">CONFIDENTIAL</span>

        {/* Paper clip */}
        <span className="paper-clip">📎</span>

        {/* NEW badge */}
        {isRevealed && (
          <span
            className="absolute font-mono font-bold"
            style={{
              top: -6, right: -5,
              background: "var(--board-new-bg)",
              color: "var(--board-new-text)",
              borderRadius: 999,
              fontSize: 6,
              padding: "1px 4px",
              letterSpacing: "0.06em",
              zIndex: 6,
            }}
          >
            NEW
          </span>
        )}

        {/* Type badge + Evidence number */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1">
            <EvidenceTypeIcon type={item.type} size={10} />
            <span
              className="font-mono font-bold tracking-widest"
              style={{ color: item.board_pin_color, fontSize: 5.5, textTransform: "uppercase", opacity: 0.85 }}
            >
              {item.type.replace("_", " ")}
            </span>
          </div>
          <span className="paper-barcode">#{item.id.replace("ev_", "EV")}</span>
        </div>

        {/* Title with highlighter */}
        <p
          dir="rtl"
          className="font-bold tracking-tight text-right leading-tight paper-annotation"
          style={{
            color: "var(--board-title)",
            fontSize: 9.5,
            lineHeight: 1.35,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            margin: "0 0 1px",
            paddingRight: 1,
          }}
        >
          {translateEvidenceTitle(item.id, item.title)}
        </p>

        {/* Short desc */}
        <p
          dir="rtl"
          className="text-right paper-typewriter"
          style={{
            color: "var(--board-muted)",
            fontSize: 7.5,
            display: "-webkit-box",
            WebkitLineClamp: 1,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            margin: 0,
            lineHeight: 1.4,
          }}
        >
          {translateEvidenceShortDesc(item.id, item.short_desc)}
        </p>

        {/* Seal + timestamp row */}
        <div className="flex items-center justify-between mt-1.5" style={{ borderTop: "1px solid var(--board-tray-divider)", paddingTop: 2 }}>
          <div className="flex items-center gap-1">
            {item.story_timestamp && (
              <span
                className="font-mono"
                style={{ color: "var(--board-muted-dark)", fontSize: 6.5, fontVariantNumeric: "tabular-nums" }}
                dir="rtl"
              >
                {formatTimestamp(item.story_timestamp)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {/* Vintage seal */}
            <div className="paper-seal" />
            {isConnected && (
              <span
                style={{
                  color: "#22c55e", fontSize: 5.5,
                  padding: "1px 3px",
                  border: "1px solid #22c55e44",
                  background: "#22c55e12",
                  fontFamily: "monospace",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                LINKED
              </span>
            )}
          </div>
        </div>

        {/* Page number */}
        <div className="flex justify-center mt-1">
          <span className="paper-barcode" style={{ fontSize: 4.5, letterSpacing: "0.25em" }}>
            ─── {item.id.replace("ev_", "PG ")} ───
          </span>
        </div>

        {/* Cyber connect button */}
        {showConnectBtn && !item.is_locked && !isConnecting && (
          <button
            className="absolute cyber-btn-small active:scale-95"
            style={{
              bottom: -14,
              left: '50%',
              marginLeft: -30,
              width: 60,
              zIndex: 15,
              cursor: "pointer",
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); playClick(); onConnectTap(item.id); }}
            aria-label="Connect evidence"
          >
            CONNECT
          </button>
        )}
      </div>
    </div>
  );
});

// ─── Tray Card ────────────────────────────────────────────────────────────────

const TrayCard = React.memo(function TrayCard({
  item,
  onPlace,
  translateEvidenceTitle,
}: {
  item: EvidenceItem;
  onPlace: (id: string) => void;
  translateEvidenceTitle: (id: string, fallback: string) => string;
}) {
  const { playClick } = useSettings();
  return (
    <button
      className="flex-shrink-0 flex flex-col items-center transition-transform active:scale-95"
      style={{
        width: 72,
        minHeight: 96,
        background: item.is_locked
          ? "var(--board-tray-card)"
          : `linear-gradient(180deg, ${item.board_pin_color}08, transparent 30%)`,
        border: `1px solid ${item.is_locked ? "var(--board-tray-card-border)" : item.board_pin_color + "44"}`,
        borderRadius: 2,
        cursor: item.is_locked ? "not-allowed" : "pointer",
        opacity: item.is_locked ? 0.45 : 1,
        position: "relative",
        overflow: "hidden",
      }}
      disabled={item.is_locked}
      onClick={() => {
        if (!item.is_locked) {
          playClick();
          onPlace(item.id);
        }
      }}
      aria-label={`${item.title_en} – tap to place on board`}
    >
      {/* Evidence bag grid pattern (clear bag effect) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(${item.board_pin_color}08 1px, transparent 1px),
            linear-gradient(90deg, ${item.board_pin_color}08 1px, transparent 1px)
          `,
          backgroundSize: "8px 8px",
          opacity: 0.5,
        }}
      />

      {/* Yellow evidence tape header */}
      <div
        className="w-full py-0.5 flex items-center justify-center gap-1"
        style={{
          background: !item.is_locked
            ? `repeating-linear-gradient(90deg, #E8B830, #E8B830 6px, #1A1A1A 6px, #1A1A1A 8px)`
            : "var(--board-tray-card-border)",
          minHeight: 10,
        }}
      >
        <span
          className="font-mono font-bold tracking-widest"
          style={{
            color: !item.is_locked ? "#1A1A1A" : "var(--board-muted-dark)",
            fontSize: 5,
            textShadow: !item.is_locked ? "none" : "none",
          }}
        >
          EVIDENCE
        </span>
      </div>

      <div className="flex flex-col items-center flex-1 justify-center px-1 py-1">
        <PushPin color={item.is_locked ? "#3A3A3A" : item.board_pin_color} size={12} />
        <div className="mt-0.5 flex items-center justify-center" style={{ fontSize: 14 }}>
          {item.is_locked ? <span>🔒</span> : <LucidTypeIcon type={item.type} size={16} className="text-amber-500/70" />}
        </div>
        <p
          dir="rtl"
          className="text-right font-bold tracking-tight w-full mt-0.5"
          style={{
            color: item.is_locked ? "var(--board-locked)" : "var(--board-secondary)",
            fontSize: 7,
            lineHeight: 1.3,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            padding: "0 1px",
          }}
        >
          {item.is_locked ? "؟؟؟" : translateEvidenceTitle(item.id, item.title)}
        </p>
      </div>

      {/* Chain of custody barcode */}
      {!item.is_locked && (
        <div
          className="w-full py-0.5 flex items-center justify-center"
          style={{ background: `${item.board_pin_color}10` }}
        >
          <span
            className="font-mono tracking-widest"
            style={{ color: "var(--board-muted-dark)", fontSize: 5, letterSpacing: "0.15em" }}
          >
            {item.id.replace("ev_", "EV")}
          </span>
        </div>
      )}
    </button>
  );
});

// ─── Mobile board hook ────────────────────────────────────────────────────────

function useMobileBoard() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return isMobile;
}

// ─── Mobile compact card ─────────────────────────────────────────────────────

interface MobileCardProps {
  item: EvidenceItem;
  isConnecting: boolean;
  isConnectingSource: boolean;
  isConnected: boolean;
  isRevealed: boolean;
  shake: boolean;
  onTap: (id: string) => void;
  onConnectTap: (id: string) => void;
  currentLanguage: "ar" | "en";
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceShortDesc: (id: string, fallback: string) => string;
}

const MobileCard = React.memo(function MobileCard({
  item,
  isConnecting,
  isConnectingSource,
  isConnected,
  isRevealed,
  shake,
  onTap,
  onConnectTap,
  currentLanguage,
  translateEvidenceTitle,
  translateEvidenceShortDesc,
}: MobileCardProps) {
  const { playClick } = useSettings();
  const borderGlow = isConnectingSource
    ? `0 0 0 2px ${item.board_pin_color}, 0 0 14px ${item.board_pin_color}88`
    : isConnecting && !isConnectingSource
    ? `0 0 0 2px var(--board-connecting-border), 0 0 12px var(--board-connecting-glow)`
    : isConnected
    ? `0 0 0 1px var(--board-connected-border), 0 0 8px var(--board-connected-glow)`
    : `var(--board-shadow-mobile)`;

  const nodeClass = [
    isRevealed ? "evidence-node-revealed" : "",
    shake ? "evidence-node-shake" : "",
    isConnecting && !isConnectingSource ? "evidence-connecting-pulse" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const unlockDesc = (() => {
    if (currentLanguage === "ar") {
      return item.unlock_condition?.description ?? "استمر في التحقيق لكشف هذا الدليل";
    } else {
      if (item.id === "ev_004") return "Connect Green USB decryption keys on the board";
      if (item.id === "ev_005") return "Uncover server entries on the board";
      if (item.id === "ev_007") return "Connect lipstick or cosmetics on the board";
      if (item.id === "ev_008") return "Connect Marcus and corporate espionage records";
      if (item.id === "ev_009") return "Verify crypto transfers on the board";
      if (item.id === "ev_010") return "Reveal Sophia's physical forensics on the board";
      return "Continue the investigation to reveal this clue";
    }
  })();

  return (
    <button
      className={`${nodeClass} w-full text-right active:scale-[0.98] transition-transform`}
      style={{
        maxWidth: 340,
        width: "90vw",
        background: item.is_locked
          ? "var(--board-card)"
          : `linear-gradient(160deg, ${item.board_pin_color}10 0%, var(--board-card-unlocked) 50%)`,
        border: `1px solid ${item.is_locked ? "var(--board-card-border)" : item.board_pin_color + "44"}`,
        borderRadius: 3,
        padding: "10px 12px",
        cursor: item.is_locked ? "not-allowed" : "pointer",
        opacity: item.is_locked ? 0.5 : 1,
        boxShadow: borderGlow,
        position: "relative",
        transition: "box-shadow 0.15s ease, transform 0.15s ease",
      }}
      disabled={item.is_locked}
      onClick={() => {
        if (item.is_locked) return;
        playClick();
        if (isConnecting && !isConnectingSource) {
          onConnectTap(item.id);
        } else {
          onTap(item.id);
        }
      }}
      aria-label={item.title_en}
      aria-pressed={isConnectingSource}
    >
      {/* Paper clip */}
      <span className="absolute pointer-events-none" style={{ top: 4, left: 6, fontSize: 14, opacity: 0.25, transform: "rotate(-20deg)" }} aria-hidden="true">📎</span>

      {isRevealed && (
        <span
          className="absolute font-mono font-bold"
          style={{
            top: -6,
            right: -6,
            background: "var(--board-new-bg)",
            color: "var(--board-new-text)",
            borderRadius: 999,
            fontSize: 7,
            padding: "1px 5px",
            letterSpacing: "0.08em",
            zIndex: 6,
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          }}
        >
          NEW
        </span>
      )}

      <div className="flex items-start gap-2.5">
        <div className="flex flex-col items-center gap-0.5">
          <PushPin color={item.is_locked ? "#3A3A3A" : item.board_pin_color} size={16} />
          <span
            className="font-mono tracking-wider"
            style={{ color: item.board_pin_color, fontSize: 6, opacity: 0.6 }}
          >
            {item.id.replace("ev_", "")}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <EvidenceTypeIcon type={item.type} size={11} />
            <span
              className="font-mono font-bold tracking-widest"
              style={{ color: item.board_pin_color, fontSize: 6, textTransform: "uppercase", opacity: 0.7 }}
            >
              {item.type.replace("_", " ")}
            </span>
            {item.story_timestamp && (
              <span
                style={{ color: "var(--board-muted-dark)", fontSize: 8, fontVariantNumeric: "tabular-nums" }}
                dir="rtl"
              >
                {formatTimestamp(item.story_timestamp)}
              </span>
            )}
          </div>
          <p
            dir="rtl"
            className="font-bold tracking-tight text-right leading-tight"
            style={{ color: "var(--board-title)", fontSize: 12, lineHeight: 1.4, margin: "0 0 3px" }}
          >
            {item.is_locked ? "؟؟؟" : translateEvidenceTitle(item.id, item.title)}
          </p>
          <p
            dir="rtl"
            className="text-right"
            style={{
              color: "var(--board-muted)",
              fontSize: 10,
              lineHeight: 1.5,
              margin: 0,
              display: "-webkit-box",
              WebkitLineClamp: 1,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.is_locked
              ? unlockDesc
              : translateEvidenceShortDesc(item.id, item.short_desc)}
          </p>
        </div>

        {!item.is_locked && !isConnecting && (
          <button
            className="flex-shrink-0 cyber-btn-small active:scale-95"
            style={{
              height: 22,
              fontSize: 6,
              padding: "2px 8px",
              cursor: "pointer",
              alignSelf: "center",
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onConnectTap(item.id);
            }}
            aria-label="Connect evidence"
          >
            CONNECT
          </button>
        )}
      </div>

      {/* Connected stamp */}
      {isConnected && (
        <div
          className="absolute font-mono font-bold tracking-widest"
          style={{
            bottom: 4,
            right: 8,
            color: "#22c55e",
            fontSize: 6,
            padding: "1px 4px",
            border: "1px solid #22c55e44",
            background: "#22c55e12",
            borderRadius: 2,
            letterSpacing: "0.1em",
          }}
        >
          CONNECTED
        </div>
      )}
    </button>
  );
});

// ─── Vertical connector between mobile cards ──────────────────────────────────

function VerticalConnector({ color = "var(--board-thread)" }: { color?: string }) {
  return (
    <div
      className="flex flex-col items-center flex-shrink-0"
      style={{ height: 28, pointerEvents: "none" }}
      aria-hidden="true"
    >
      <div
        style={{
          width: 2,
          flex: 1,
          background: `linear-gradient(to bottom, ${color}99, ${color})`,
          borderRadius: 2,
        }}
      />
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 6px ${color}`,
          flexShrink: 0,
        }}
      />
      <div
        style={{
          width: 2,
          flex: 1,
          background: `linear-gradient(to bottom, ${color}, ${color}99)`,
          borderRadius: 2,
        }}
      />
    </div>
  );
}

// ─── Main Component (controlled) ─────────────────────────────────────────────

interface EvidenceBoardProps {
  /** All evidence with is_locked computed against collected evidence */
  items: EvidenceItem[];
  /** Shared set of made connections (pairKey format) — owned by the dashboard */
  connectedPairs: Set<string>;
  /** Custom localStorage key for board state (per-case isolation) */
  boardStorageKey?: string;
  /** Called when the player makes a valid connection */
  onValidConnection: (aId: string, bId: string, conn: Connection) => void;
  /** Called when the player tries an invalid connection */
  onInvalidConnection?: () => void;
  translateEvidenceTitle: (id: string, fallback: string) => string;
  translateEvidenceShortDesc: (id: string, fallback: string) => string;
  translateEvidenceFullDesc: (id: string, fallback: string) => string;
  translateEvidenceLocation: (id: string, fallback: string) => string;
}

export default function EvidenceBoard({
  items,
  connectedPairs,
  boardStorageKey = "noir_board_state",
  onValidConnection,
  onInvalidConnection,
  translateEvidenceTitle,
  translateEvidenceShortDesc,
  translateEvidenceFullDesc,
  translateEvidenceLocation,
}: EvidenceBoardProps) {
  const isMobile = useMobileBoard();
  const { playClick, currentLanguage, t, theme } = useSettings();
  const isAr = currentLanguage === "ar";

  // Board-local state
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>({});
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  const boardHydrated = useRef(false);
  useEffect(() => {
    if (boardHydrated.current) return;
    boardHydrated.current = true;
    try {
      const saved = localStorage.getItem(boardStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.placedIds)) setPlacedIds(parsed.placedIds);
        if (parsed.nodePositions) setNodePositions(parsed.nodePositions);
        if (Array.isArray(parsed.revealedIds)) setRevealedIds(new Set(parsed.revealedIds));
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardStorageKey]);

  // Debounced board state persistence — 500ms
  const boardSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!boardHydrated.current) return;
    if (boardSaveTimerRef.current) clearTimeout(boardSaveTimerRef.current);
    boardSaveTimerRef.current = setTimeout(() => {
      try {
        const stateToSave = {
          placedIds,
          nodePositions,
          revealedIds: Array.from(revealedIds),
        };
        localStorage.setItem(boardStorageKey, JSON.stringify(stateToSave));
      } catch { /* ignore */ }
    }, 500);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedIds, nodePositions, revealedIds, boardStorageKey]);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [shakeIds, setShakeIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const evidenceMap = useMemo(() => new Map(items.map((e) => [e.id, e])), [items]);
  const trayItems = useMemo(() => items.filter((e) => !placedIds.includes(e.id)), [items, placedIds]);

  const getNodeCenter = useCallback(
    (id: string): { x: number; y: number } | null => {
      const pos = nodePositions[id];
      if (!pos) return null;
      return { x: pos.x + 55, y: pos.y + 60 };
    },
    [nodePositions]
  );

  // Refs that track pending timeouts so they can be cancelled on unmount
  const pendingTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // Helper: schedule a timeout that is automatically tracked and cleared on unmount
  const safeTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      pendingTimeoutsRef.current.delete(id);
      fn();
    }, ms);
    pendingTimeoutsRef.current.add(id);
    return id;
  }, []);

  // Cancel all pending timeouts on unmount
  useEffect(() => {
    const currentTimeouts = pendingTimeoutsRef.current;
    return () => {
      currentTimeouts.forEach(clearTimeout);
      currentTimeouts.clear();
    };
  }, []);

  const placeOnBoard = useCallback(
    (id: string) => {
      // On mobile, canvasRef is not rendered — use a sensible default canvas size.
      const canvas = canvasRef.current;
      const canvasWidth = canvas ? canvas.getBoundingClientRect().width : 360;
      const cols = Math.floor((canvasWidth - 130) / 130) || 1;
      const idx = placedIds.length;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 20 + col * 130 + Math.random() * 20;
      const y = 20 + row * 160 + Math.random() * 20;

      setPlacedIds((prev) => [...prev, id]);
      setNodePositions((prev) => ({ ...prev, [id]: { x, y } }));
      setNewIds((prev) => new Set(prev).add(id));
      safeTimeout(() => {
        setNewIds((prev) => {
          const n = new Set(prev);
          n.delete(id);
          return n;
        });
      }, 800);
    },
    [placedIds, safeTimeout]
  );

  const handleDragStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent, id: string) => {
      if (evidenceMap.get(id)?.is_locked) return;
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pos = nodePositions[id];
      if (!pos) return;
      dragRef.current = {
        id,
        offsetX: clientX - rect.left - pos.x,
        offsetY: clientY - rect.top - pos.y,
      };
    },
    [evidenceMap, nodePositions]
  );

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const activeDrag = dragRef.current;
    if (!activeDrag) return;

    const touch = "touches" in e ? e.touches[0] : null;
    if ("touches" in e && !touch) return;

    const clientX = touch?.clientX ?? (e as React.MouseEvent).clientX;
    const clientY = touch?.clientY ?? (e as React.MouseEvent).clientY;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width - 115, clientX - rect.left - activeDrag.offsetX));
    const y = Math.max(0, Math.min(rect.height - 130, clientY - rect.top - activeDrag.offsetY));
    setNodePositions((prev) => ({ ...prev, [activeDrag.id]: { x, y } }));
  }, []);

  const handleCanvasMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  // Connection logic — validity from data; state ownership in parent
  const handleConnectTap = useCallback(
    (id: string) => {
      if (!connectingFrom) {
        setConnectingFrom(id);
        return;
      }
      if (connectingFrom === id) {
        setConnectingFrom(null);
        return;
      }

      const key = pairKey(connectingFrom, id);
      if (connectedPairs.has(key)) {
        setConnectingFrom(null);
        return;
      }

      const srcItem = evidenceMap.get(connectingFrom);
      const conn = srcItem?.connections.find((c) => c.connects_to_id === id);
      const reverseItem = evidenceMap.get(id);
      const reverseConn = reverseItem?.connections.find((c) => c.connects_to_id === connectingFrom);
      const validConn = conn ?? reverseConn;

      if (validConn) {
        setRevealedIds((prev) => new Set(prev).add(id).add(connectingFrom));
        onValidConnection(connectingFrom, id, validConn);

        const toastId = Math.random().toString(36).slice(2);
        const newToast: ToastData = {
          id: toastId,
          ui_message: validConn.reveal_payload.ui_message,
          score_bonus: validConn.reveal_payload.score_bonus,
          reveal_type: validConn.reveal_type,
          sfx_key: validConn.reveal_payload.sfx_key,
          exiting: false,
        };
        setToasts((prev) => [...prev, newToast]);
        safeTimeout(() => {
          setToasts((prev) => prev.map((t) => (t.id === toastId ? { ...t, exiting: true } : t)));
          safeTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toastId)), 400);
        }, 3500);
      } else {
        onInvalidConnection?.();
        setShakeIds((prev) => new Set(prev).add(connectingFrom).add(id));
        safeTimeout(() => {
          setShakeIds((prev) => {
            const n = new Set(prev);
            n.delete(connectingFrom);
            n.delete(id);
            return n;
          });
        }, 500);
      }

      setConnectingFrom(null);
    },
    [connectingFrom, connectedPairs, evidenceMap, onValidConnection, onInvalidConnection, safeTimeout]
  );

  const handleNodeTap = useCallback(
    (id: string) => {
      if (connectingFrom) {
        handleConnectTap(id);
        return;
      }
      setSelectedId(id);
    },
    [connectingFrom, handleConnectTap]
  );

  const svgLines = useMemo(
    () =>
      Array.from(connectedPairs)
        .map((key) => {
          const [aId, bId] = key.split("--");
          const a = getNodeCenter(aId);
          const b = getNodeCenter(bId);
          return { key, a, b };
        })
        .filter((l) => l.a && l.b),
    [connectedPairs, getNodeCenter]
  );

  // Memoized set of all evidence IDs that participate in any connection (for O(1) lookup)
  const connectedIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const pair of connectedPairs) {
      const [a, b] = pair.split("--");
      set.add(a);
      set.add(b);
    }
    return set;
  }, [connectedPairs]);

  const selectedItem = selectedId ? evidenceMap.get(selectedId) : null;

  // ── Mobile render ────────────────────────────────────────────────────────────
  if (isMobile) {
    const placedItems = placedIds
      .map((id) => evidenceMap.get(id))
      .filter((e): e is EvidenceItem => !!e);

    return (
      <div
        className="flex flex-col flex-1 overflow-hidden select-none relative"
        style={{ minHeight: 0 }}
      >
        {/* Placed cards — vertical scroll */}
        <div
          className="flex-1 overflow-y-auto noir-scroll-contain"
          style={{ WebkitOverflowScrolling: "touch" }}
          role="region"
          aria-label="Evidence board"
        >
          {connectingFrom && (
            <div
              className="sticky top-0 z-20 text-center font-bold font-mono"
              style={{
                background: "var(--board-banner-bg)",
                border: "1px solid var(--board-banner-border)",
                color: "#D4944A",
                padding: "8px 16px",
                fontSize: 11,
                letterSpacing: "0.08em",
              }}
              aria-live="polite"
            >
              ● اختر الدليل الثاني — SELECT TARGET
            </div>
          )}

          {placedItems.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center h-40 pointer-events-none"
              aria-hidden="true"
            >
              <p
                className="font-mono text-center"
                style={{ color: "var(--board-empty)", fontSize: 11, letterSpacing: "0.1em" }}
              >
                {isAr ? "── ثبّت الأدلة على اللوحة ──" : "── PIN EVIDENCE TO THE BOARD ──"}
              </p>
              <p
                dir="rtl"
                className="text-center mt-2"
                style={{ color: "var(--board-empty-ar)", fontSize: 10 }}
              >
                اضغط على الأدلة أدناه لتثبيتها
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center py-4 gap-0">
              {placedItems.map((item, idx) => {
                const isConnected = connectedIdSet.has(item.id);
                const showConnector = idx < placedItems.length - 1;
                return (
                  <React.Fragment key={item.id}>
                    <MobileCard
                      item={item}
                      isConnecting={!!connectingFrom}
                      isConnectingSource={connectingFrom === item.id}
                      isConnected={isConnected}
                      isRevealed={revealedIds.has(item.id)}
                      shake={shakeIds.has(item.id)}
                      onTap={handleNodeTap}
                      onConnectTap={handleConnectTap}
                      currentLanguage={currentLanguage}
                      translateEvidenceTitle={translateEvidenceTitle}
                      translateEvidenceShortDesc={translateEvidenceShortDesc}
                    />
                    {showConnector && (
                      <VerticalConnector
                        color={
                          isConnected || connectedIdSet.has(placedItems[idx + 1]?.id ?? "")
                            ? "var(--board-thread)"
                            : "rgba(255,255,255,0.12)"
                        }
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Evidence Tray */}
        <div
          className="flex-shrink-0"
          style={{ background: "var(--board-tray)", borderTop: "1px solid var(--board-tray-border)", zIndex: 25 }}
          role="region"
          aria-label="Evidence tray"
        >
          <div
            className="flex items-center justify-between px-4 py-2"
          style={{ borderBottom: "1px solid var(--board-tray-divider)" }}
        >
            <span className="font-mono" style={{ color: "var(--board-muted-dark)", fontSize: 9, letterSpacing: "0.12em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {trayItems.filter((e) => !e.is_locked).length} {isAr ? "متاح" : "AVAILABLE"}
            </span>
            <span dir="rtl" style={{ color: "#D4944A", fontSize: 9, letterSpacing: "0.08em" }}>
              الأدلة المجمعة
            </span>
          </div>
          <div
            className="flex gap-2 px-3 py-3 overflow-x-auto"
            style={{ scrollbarWidth: "none" }}
            role="list"
            aria-label="Evidence items"
          >
            {trayItems.length === 0 ? (
              <div
                className="flex-1 flex items-center justify-center font-mono"
                style={{ color: "var(--board-empty-all)", fontSize: 10, height: 90 }}
              >
                {isAr ? "— جميع الأدلة مثبتة —" : "— ALL EVIDENCE PLACED —"}
              </div>
            ) : (
              trayItems.map((item) => (
                <div key={item.id} role="listitem">
                  <TrayCard
                    item={item}
                    onPlace={placeOnBoard}
                    translateEvidenceTitle={translateEvidenceTitle}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Toast Notifications */}
        <div
          className="absolute left-4 right-4 flex flex-col gap-2 pointer-events-none"
          style={{ bottom: 130, zIndex: 50 }}
          aria-live="polite"
          aria-atomic="false"
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <Toast
                key={toast.id}
                toast={toast}
                onDismiss={() => dismissToast(toast.id)}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Detail Modal */}
        {selectedItem && (
          <EvidenceDetailModal
            item={selectedItem}
            allEvidence={items}
            connectedPairs={connectedPairs}
            onClose={() => setSelectedId(null)}
            onStartConnect={(id) => {
              setConnectingFrom(id);
              setSelectedId(null);
            }}
            currentLanguage={currentLanguage}
            translateEvidenceTitle={translateEvidenceTitle}
            translateEvidenceShortDesc={translateEvidenceShortDesc}
            translateEvidenceFullDesc={translateEvidenceFullDesc}
            translateEvidenceLocation={translateEvidenceLocation}
          />
        )}
      </div>
    );
  }

  // ── Desktop render (freeform drag canvas) ─────────────────────────────────────
  return (
    <div className="flex flex-col flex-1 overflow-hidden select-none relative" style={{ minHeight: 0 }}>
      {/* ── Board Canvas (Photo-realistic Desk) ── */}
      <div
        ref={canvasRef}
        className={`flex-1 relative overflow-hidden ${theme === "light" ? "desk-surface-light" : "desk-surface"}`}
        style={{
          cursor: connectingFrom ? "crosshair" : "default",
        }}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onTouchMove={handleCanvasMouseMove}
        onTouchEnd={handleCanvasMouseUp}
        onClick={() => {
          if (connectingFrom) setConnectingFrom(null);
        }}
        role="region"
        aria-label="Evidence board canvas"
      >
        {/* Coffee stain on desk - subtle accent */}
        <div className="desk-coffee-stain" aria-hidden="true">
          <svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="90" cy="70" rx="65" ry="40" fill="#3A1E0A" opacity="0.25" transform="rotate(-15, 90, 70)" />
            <ellipse cx="90" cy="70" rx="55" ry="32" fill="#3A1E0A" opacity="0.15" transform="rotate(-15, 90, 70)" />
            <circle cx="140" cy="90" r="18" fill="#3A1E0A" opacity="0.12" />
            <circle cx="145" cy="85" r="8" fill="#3A1E0A" opacity="0.08" />
            <ellipse cx="60" cy="100" rx="20" ry="12" fill="#3A1E0A" opacity="0.08" transform="rotate(10, 60, 100)" />
          </svg>
        </div>

        {/* SVG thread layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 5 }}
          aria-hidden="true"
        >
          <defs>
            <filter id="threadGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {svgLines.map(({ key, a, b }) => {
            if (!a || !b) return null;
            const len = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
            return (
              <g key={key}>
                {/* Shadow thread */}
                <line x1={a.x + 1} y1={a.y + 1} x2={b.x + 1} y2={b.y + 1} stroke="rgba(0,0,0,0.15)" strokeWidth="3" strokeLinecap="round" />
                {/* Main amber thread */}
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#D97706"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeDasharray={len}
                  strokeDashoffset={len}
                  className="evidence-thread-animated"
                  style={{ animation: `threadDraw ${Math.max(0.3, len / 3000)}s ease-out forwards` }}
                />
                {/* Thread glow */}
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="rgba(217,119,6,0.08)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  filter="url(#threadGlow)"
                />
                {/* Amber endpoint dots */}
                <circle cx={a.x} cy={a.y} r="2.5" fill="#D97706" opacity="0.5" />
                <circle cx={b.x} cy={b.y} r="2.5" fill="#D97706" opacity="0.5" />
              </g>
            );
          })}
        </svg>

        {/* Empty state */}
        {placedIds.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" aria-hidden="true">
            <p className="font-mono text-center" style={{ color: "var(--board-empty)", fontSize: 11, letterSpacing: "0.1em" }}>
              {isAr ? "── ثبّت الأدلة على اللوحة ──" : "── PIN EVIDENCE TO THE BOARD ──"}
            </p>
            <p dir="rtl" className="text-center mt-2" style={{ color: "var(--board-empty-ar)", fontSize: 10 }}>
              اضغط على الأدلة أدناه لتثبيتها
            </p>
          </div>
        )}

        {/* Connecting mode indicator */}
        {connectingFrom && (
          <div
            className="absolute top-3 left-1/2 z-30 font-bold"
            style={{
              transform: "translateX(-50%)",
              background: "var(--board-banner-bg-desktop)",
              border: "1px solid var(--board-banner-border-desktop)",
              color: "#D4944A",
              borderRadius: 999,
              padding: "5px 14px",
              fontSize: 10,
              letterSpacing: "0.1em",
              pointerEvents: "none",
            }}
            aria-live="polite"
          >
            ● اختر الدليل الثاني — SELECT TARGET
          </div>
        )}

        {/* Board nodes */}
        {placedIds.map((id) => {
          const item = evidenceMap.get(id);
          const pos = nodePositions[id];
          if (!item || !pos) return null;
          return (
            <div
              key={id}
              style={{ position: "absolute", left: pos.x, top: pos.y, zIndex: connectingFrom === id ? 20 : 10 }}
            >
              <BoardNode
                item={item}
                isConnecting={!!connectingFrom}
                isConnectingSource={connectingFrom === id}
                isConnected={connectedIdSet.has(id)}
                isRevealed={revealedIds.has(id)}
                shake={shakeIds.has(id)}
                isNew={newIds.has(id)}
                onDragStart={handleDragStart}
                onTap={handleNodeTap}
                onConnectTap={handleConnectTap}
                translateEvidenceTitle={translateEvidenceTitle}
                translateEvidenceShortDesc={translateEvidenceShortDesc}
              />
            </div>
          );
        })}
      </div>

      {/* ── Evidence Tray ── */}
      <div
        className="flex-shrink-0"
        style={{ background: "var(--board-tray)", borderTop: "1px solid var(--board-tray-border)", zIndex: 25 }}
        role="region"
        aria-label="Evidence tray"
      >
        <div className="flex items-center justify-between px-4 py-2" style={{ borderBottom: "1px solid var(--board-tray-divider)" }}>
          <span className="font-mono" style={{ color: "var(--board-muted-dark)", fontSize: 9, letterSpacing: "0.12em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {trayItems.filter((e) => !e.is_locked).length} {isAr ? "متاح" : "AVAILABLE"}
          </span>
          <span dir="rtl" style={{ color: "#D4944A", fontSize: 9, letterSpacing: "0.08em" }}>
            الأدلة المجمعة
          </span>
        </div>

        <div className="flex gap-2 px-3 py-3 overflow-x-auto" style={{ scrollbarWidth: "none" }} role="list" aria-label="Evidence items">
          {trayItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center font-mono" style={{ color: "var(--board-empty-all)", fontSize: 10, height: 90 }}>
              {isAr ? "— جميع الأدلة مثبتة —" : "— ALL EVIDENCE PLACED —"}
            </div>
          ) : (
            trayItems.map((item) => (
              <div key={item.id} role="listitem">
                <TrayCard
                  item={item}
                  onPlace={placeOnBoard}
                  translateEvidenceTitle={translateEvidenceTitle}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Toast Notifications ── */}
      <div
        className="absolute left-4 right-4 flex flex-col gap-2 pointer-events-none"
        style={{ bottom: 130, zIndex: 50 }}
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={() => dismissToast(toast.id)} />
          ))}
        </AnimatePresence>
      </div>

      {/* ── Detail Modal ── */}
      {selectedItem && (
        <EvidenceDetailModal
          item={selectedItem}
          allEvidence={items}
          connectedPairs={connectedPairs}
          onClose={() => setSelectedId(null)}
          onStartConnect={(id) => {
            setConnectingFrom(id);
            setSelectedId(null);
          }}
          currentLanguage={currentLanguage}
          translateEvidenceTitle={translateEvidenceTitle}
          translateEvidenceShortDesc={translateEvidenceShortDesc}
          translateEvidenceFullDesc={translateEvidenceFullDesc}
          translateEvidenceLocation={translateEvidenceLocation}
        />
      )}
    </div>
  );
}
