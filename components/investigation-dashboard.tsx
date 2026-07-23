"use client";

import React, {
  useState, useCallback, useEffect, useMemo, useRef, lazy, Suspense,
} from "react";
import { motion, AnimatePresence } from "motion/react";
const EvidenceBoard = lazy(() => import("@/components/evidence-board"));
import CinematicInspectorOverlay from "@/components/cinematic-inspector";
import GameTutorial from "@/components/game-tutorial";
import CaseOverview from "@/components/investigation/CaseOverview";
import SuspectsSection from "@/components/investigation/SuspectsSection";
import EvidenceNotebook from "@/components/investigation/EvidenceNotebook";
import AccusationModal from "@/components/investigation/AccusationModal";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { useSettings } from "@/app/context/SettingsContext";
import casesFile from "@/lib/cases.json";
import {
  type CaseData, type CasesFile, type Connection, type DialogueOption,
  type DialogueReveal, type EvidenceItem, type Suspect,
  pairKey, formatTimestamp,
} from "@/lib/game-types";
import { obfuscateSolution, type ObfuscatedSolution } from "@/lib/solution-obfuscator";
import { markCaseCompleted, clearCaseProgress } from "@/lib/case-state-manager";

// ─── Tab config ───────────────────────────────────────────────────────────────

type TabId = "case" | "board" | "suspects" | "notebook" | "conclusions" | "accusation";

const TABS: { id: TabId; icon: string }[] = [
  { id: "case",        icon: "🗂"  },
  { id: "board",       icon: "📌"  },
  { id: "suspects",    icon: "👤"  },
  { id: "notebook",    icon: "📓"  },
  { id: "conclusions", icon: "🧩"  },
  { id: "accusation",  icon: "⚖️" },
];

const GAME_STATE_VERSION = "v1.2";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDetectiveTitle(stars: number, lang: "ar" | "en"): string {
  if (lang === "en") {
    if (stars >= 3) return "🕵️‍♂️ Modern-Day Sherlock Holmes";
    if (stars === 2) return "🔍 Professional Detective";
    return "📋 Assistant Detective in Training";
  }
  if (stars >= 3) return "🕵️‍♂️ شرلوك هولمز العصر الحديث";
  if (stars === 2) return "🔍 مُحقق محترف";
  return "📋 مُساعد مُحقق تحت التدريب";
}

function useTypewriter(
  text: string, speed = 18,
  onTick?: () => void, onComplete?: () => void
): string {
  const [displayed, setDisplayed] = useState("");
  const indexRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setDisplayed(""); indexRef.current = 0;
    if (!text) return;
    intervalRef.current = setInterval(() => {
      indexRef.current += 1;
      setDisplayed(text.slice(0, indexRef.current));
      onTick?.();
      if (indexRef.current >= text.length && intervalRef.current) {
        clearInterval(intervalRef.current); intervalRef.current = null; onComplete?.();
      }
    }, speed);
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; } };
  }, [text, speed, onTick, onComplete]);
  return displayed;
}

// ─── Translation dictionaries (case_001) ─────────────────────────────────────

const DIALOGUE_TEXT_TRANSLATIONS: Record<string, string> = {
  "s1_greeting": "Detective, I am here to cooperate fully. This situation is so unfortunate. Alex is a wonderful colleague.",
  "s1_alibi": "I was in my hotel room. The room service bill proves that from 11:30 PM onwards. You can check for yourself.",
  "s1_work_role": "I evaluate the technical infrastructure. My access is limited to specific systems only. I don't touch the code.",
  "s1_axiom_denial": "Axiom Corp? Of course not. I am an independent consultant, working solely for myself.",
  "s1_pressure_1": "That is... a strange coincidence. But I wasn't there. The bill proves it.",
  "s1_pressure_2": "I... I don't know how that cup got there. Maybe we shared an early meeting...",
  "s1_badge_confrontation": "That badge was for an old work assignment! It has nothing to do with what happened at all!",
  "s1_near_confession": "I... I can't... this is too much...",
  "s1_confession": "Fine... yes! I worked for Axiom. They sent me a month ago under a consultant cover. The mission was to get the code before the launch. Alex discovered my unauthorized access that night, so I had to... I drugged the coffee. I am sorry...",
  "s1_no_comment": "I have nothing to add right now.",
  "s2_greeting": "I'm angry at the company, yes. But I didn't do anything. My promotion was rejected unfairly, but that doesn't mean I'm a criminal.",
  "s2_alibi": "I was at 'The Anchor' bar until about midnight. I have witnesses. After that, I went straight home.",
  "s2_job_hunting": "After my promotion was rejected, I started thinking about my future. That's my right! But I didn't steal anything and didn't hurt anyone.",
  "s2_saw_sofia": "To be honest... I saw Sofia leaving the company building around 12 AM while I was in the parking lot. She was carrying a large bag and was in a big hurry. I thought it was normal at the time.",
  "s2_no_comment": "I don't want to talk anymore.",
  "s3_greeting": "Alex is the best person I've ever worked with in my life. Who would do this? Tell me, how can I help?",
  "s3_alibi": "I was in my apartment completing some work. The security camera in the apartment building and internet logs prove that I did not leave.",
  "s3_sofia_access": "Yes... I gave her temporary access to review documentation files only. I trusted her. Oh god, did this happen because of me?",
  "s3_no_comment": "This is all I can say.",
};

const DIALOGUE_OPTION_TRANSLATIONS: Record<string, string> = {
  "q_sofia_001": "📍 Where were you on the night of the incident (11 PM – 12 AM)?",
  "q_sofia_002": "🔍 What is the nature of your work with TechNova exactly?",
  "q_sofia_003": "🏢 Do you have any connection with Axiom Corp?",
  "q_sofia_004": "🔴 [Requires: Message + Forensics] The victim was lured to the scene and drugged in cold blood.",
  "q_exit_to_board": "↩️ End dialogue for now. Return to evidence board.",
  "q_sofia_005": "☕ [Requires: Cup + Report] The cup found near the victim bears your lipstick and Midazolam.",
  "q_sofia_006": "🪪 [Requires: ev_005 or ev_010] We found an Axiom Corp badge under your desk with your name.",
  "q_exit_to_board_pressure": "↩️ I need more evidence. Return to evidence board.",
  "q_sofia_007": "💥 [Requires: ev_011 + ev_012] The USB has exclusive Axiom encryption, and your account received $50K.",
  "q_sofia_006_alt": "🪪 [Requires: ev_005] We found an Axiom Corp badge under your desk with your name.",
  "q_sofia_007b": "💻 [Requires: ev_011] The encryption expert proves the USB carries the exclusive Axiom protocol.",
  "q_sofia_007_alt": "💥 [Requires: ev_012] Your bank account received $50K from Axiom two days before the crime.",
  "q_sofia_final": "⚖️ Confess now. All evidence proves you drugged Alex and stole the code for Axiom.",
  "q_back_to_start_post_confession": "✅ Done. Proceed to formal accusation.",
  "q_exit_from_no_comment": "↩️ Return to evidence board.",
  "q_marcus_001": "📧 [Requires: ev_004] Why were you looking for a job at another company?",
  "q_marcus_002": "📍 Where were you on the night of the incident?",
  "q_marcus_003": "👁️ Did you notice anything suspicious before the incident?",
  "q_marcus_back_to_start": "↩️ Thank you. Back to start.",
  "q_exit_to_board_marcus": "🔍 Analyze this information on the evidence board.",
  "q_exit_from_marcus_no_comment": "↩️ Return to evidence board.",
  "q_lena_001": "📍 Where were you on the night of the incident?",
  "q_lena_002": "🔑 Did you give Sofia access privileges to the server room?",
  "q_lena_back_to_start": "↩️ Thank you for your cooperation. Back to start.",
  "q_exit_to_board_lena": "🔍 Analyze this revelation on the evidence board.",
  "q_exit_from_lena_no_comment": "↩️ Return to evidence board.",
};

const REVEAL_MESSAGE_TRANSLATIONS: Record<string, string> = {
  "لينا كشفت أن سوفيا حصلت على وصول داخلي بطريقة شرعية تماماً! يمكنك الآن مواجهة سوفيا بهذا.":
    "Lena revealed that Sofia obtained legitimate internal access! You can now confront Sofia with this.",
  "ماركوس يُلمح إلى معاملات مالية مريبة لاحظها على الشبكة!":
    "Marcus hints at suspicious financial transactions on the network!",
  "🔍 تطابق! أحمر الشفاه على الكوب يتطابق مع ما يظهر على المعطف في اللقطة.":
    "Match! The lipstick on the cup matches the mark on the coat in the footage.",
  "🔍 الكوب + التقرير الجنائي: مادة Midazolam في الكوب نفسها موجودة في دم الضحية. القهوة هي وسيلة التخدير!":
    "Mug + Forensics Report: Midazolam in the cup is the same drug found in the victim's blood. The coffee was the sedative!",
  "💥 دليل حاسم! بروتوكول تشفير الـUSB هو نظام AxiomShield v3.2 المملوك حصرياً لشركة Axiom Corp. لا يمكن الحصول عليه خارجها.":
    "Decisive Clue! The USB's encryption is AxiomShield v3.2, owned exclusively by Axiom Corp.",
  "📊 رسائل ماركوس + التحويل البنكي: التوقيتات متقاربة. لكن هل هو من استلم الأموال؟":
    "Marcus's messages + Bank transfer: the timings align, but did he actually receive the money?",
  "💥 دليل حاسم! تشفير الـUSB حصري لـ Axiom Corp. الـUSB أُعِدَّ داخل Axiom وأُعطي لسوفيا!":
    "Decisive Clue! The USB's encryption is exclusive to Axiom Corp. It was prepared inside Axiom and given to Sofia!",
  "💥 الرابط الأخير! حساب ReyzConsult البنكي مرتبط بـ Axiom Corp. سوفيا عميلة مأجورة!":
    "The Final Link! The ReyzConsult bank account is connected to Axiom Corp. Sofia is a paid agent!",
  "🪪 بطاقة Axiom + تقرير التشفير: يمكنك الآن مواجهة سوفيا بوجودها داخل Axiom Corp!":
    "Axiom Badge + Encryption Report: You can now confront Sofia with her presence at Axiom Corp!",
  "📊 اللقطة المُحسَّنة + لقطة المراقبة الأصلية: التطابق في المشية والملابس يُثبت هوية المشتبه به!":
    "Enhanced Footage + Original CCTV: The match in gait and clothing proves the suspect's identity!",
  "🪪 اللقطة المُحسَّنة + بطاقة Axiom: سوفيا في اللقطة هي نفسها حاملة بطاقة Axiom Corp. يمكنك مواجهتها الآن!":
    "Enhanced Footage + Axiom Badge: Sofia in the footage is the Axiom Corp badge holder. Confront her now!",
  "📊 تقرير التشفير + الـUSB: البروتوكول حصري لـ Axiom ولا يُباع تجارياً. الجهاز أُعِدَّ داخل Axiom تحديداً!":
    "Encryption Report + USB: The protocol is exclusive to Axiom and not sold commercially. The device was specifically prepared inside Axiom!",
  "💻 تقرير التشفير + بطاقة Axiom: دليل دامغ على أن سوفيا مرتبطة بـ Axiom. يمكنك مواجهتها بتقرير التشفير مباشرةً!":
    "Encryption Report + Axiom Badge: Damning proof that Sofia is linked to Axiom. Confront her directly with the report!",
  "💥 تقرير التشفير + وثيقة ReyzConsult: الصورة مكتملة. يمكنك الآن تقديم الحجة النهائية لسوفيا!":
    "Encryption Report + ReyzConsult Document: The picture is complete. Present the final argument to Sofia!",
  "📊 وثيقة ReyzConsult + بطاقة Axiom: Reyes = سوفيا ريس. الشركة الوهمية مُسجَّلة باسمها المشفَّر!":
    "ReyzConsult Document + Axiom Badge: Reyes = Sofia Reyes. The shell company is registered under her encrypted name!",
  "💥 وثيقة الشركة الوهمية + سجل التحويل البنكي: الدليل المالي مكتمل. واجه سوفيا بمبلغ الـ$50,000!":
    "Shell Company Document + Bank Transfer: Financial proof is complete. Confront Sofia with the $50,000!",
  "💥 وثيقة ReyzConsult + تقرير التشفير: كل الخيوط تقود لسوفيا وعلاقتها بـ Axiom. اللعبة انتهت!":
    "ReyzConsult Document + Encryption Report: All threads lead to Sofia and her link to Axiom. Game over!",
};

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface GameToast { id: string; message: string; tone: "info" | "success" | "danger"; }
interface Conclusion { id: string; message: string; timestamp: number; }

// ─── Component Props ──────────────────────────────────────────────────────────

interface InvestigationDashboardProps {
  caseId: string;
  onExitToSelect: () => void;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function InvestigationDashboard({ caseId, onExitToSelect }: InvestigationDashboardProps) {
  const {
    isAudioOn, currentLanguage, vibration, theme,
    toggleAudio, changeLanguage, toggleVibration, toggleTheme,
    playClick, triggerHaptic, playTypewriterTick, stopAllAmbient,
    resetTypewriterTick, t,
  } = useSettings();

  // ── Case data ──────────────────────────────────────────────────────────────
  const CASE = useMemo(() => {
    const all = (casesFile as unknown as CasesFile)?.cases ?? [];
    return all.find((c) => c.id === caseId) ?? all[0] ?? null;
  }, [caseId]);

  const EVIDENCE = useMemo(() => CASE?.evidence ?? [], [CASE]);
  const SUSPECTS = useMemo(() => CASE?.suspects ?? [], [CASE]);

  const INITIAL_EVIDENCE_IDS = useMemo(
    () => EVIDENCE.filter((e) => e?.is_initially_available).map((e) => e.id),
    [EVIDENCE]
  );

  // Pre-compute obfuscated solution (never stored as plain object in state)
  const obfuscatedSolution = useMemo<ObfuscatedSolution>(() => {
    const sol = CASE?.solution;
    if (!sol) return { blob: "" };
    return obfuscateSolution(
      {
        culprit_id:            sol.culprit_id,
        motive_id:             sol.motive_id,
        method_id:             sol.method_id,
        location_id:           sol.location_id,
        decisive_evidence_ids: sol.decisive_evidence_ids,
      },
      caseId
    );
  }, [CASE, caseId]);

  // ── UI state ───────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<TabId>("case");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadText, setScratchpadText] = useState("");
  const [showTutorial, setShowTutorial] = useState(false);
  const [boardSessionKey, setBoardSessionKey] = useState(0);
  const toastTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const isAr = currentLanguage === "ar";

  // ── Game state ─────────────────────────────────────────────────────────────
  const [score, setScore] = useState(CASE?.player_state_defaults?.score ?? 1000);
  const [accusationsRemaining, setAccusationsRemaining] = useState(
    CASE?.player_state_defaults?.accusations_remaining ?? 3
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [collectedIds, setCollectedIds] = useState<Set<string>>(() => new Set(INITIAL_EVIDENCE_IDS));
  const [connectedPairs, setConnectedPairs] = useState<Set<string>>(new Set());
  const [stress, setStress] = useState<Record<string, number>>(() =>
    Object.fromEntries(SUSPECTS.map((s) => [s.id, s.stress_meter?.initial_value ?? 0]))
  );
  const [unlockedQuestions, setUnlockedQuestions] = useState<Record<string, Set<string>>>(() =>
    Object.fromEntries(SUSPECTS.map((s) => [s.id, new Set<string>()]))
  );
  const [activeSuspectId, setActiveSuspectId] = useState<string | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<Record<string, string>>(() =>
    Object.fromEntries(SUSPECTS.map((s) => [s.id, s.dialogue_tree?.initial_node_id ?? ""]))
  );
  const [confessed, setConfessed] = useState<Set<string>>(new Set());
  const [gameResult, setGameResult] = useState<null | "win" | "lose">(null);
  const [toasts, setToasts] = useState<GameToast[]>([]);
  const [conclusions, setConclusions] = useState<Conclusion[]>([]);
  const [gameHydrated, setGameHydrated] = useState(false);
  const [selectedEvidenceForInspector, setSelectedEvidenceForInspector] = useState<EvidenceItem | null>(null);
  const [lastSaveTime, setLastSaveTime] = useState<number | null>(null);
  const [confettiPieces, setConfettiPieces] = useState<{ x: number; y: number; color: string; rotation: number; speed: number }[] | null>(null);
  const [showTutorialBadge, setShowTutorialBadge] = useState(false);

  // ── Refs ───────────────────────────────────────────────────────────────────
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPausedRef = useRef(false);
  const elapsedSecondsRef = useRef(elapsedSeconds);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scratchpadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scratchpadValueRef = useRef(scratchpadText);
  const scratchpadHydrated = useRef(false);

  // Per-case localStorage keys
  const STATE_KEY = `noir_game_state_${caseId}`;
  const BOARD_KEY = `noir_board_state_${caseId}`;
  const PAD_KEY   = `detective-scratchpad-${caseId}`;

  useEffect(() => { elapsedSecondsRef.current = elapsedSeconds; }, [elapsedSeconds]);

  // ── Hydration ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameHydrated) return;
    setGameHydrated(true);

    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (parsed.version !== GAME_STATE_VERSION) {
          [STATE_KEY, BOARD_KEY, PAD_KEY].forEach((k) => {
            try { localStorage.removeItem(k); } catch { /**/ }
          });
          setCollectedIds(new Set(INITIAL_EVIDENCE_IDS));
          return;
        }
        if (typeof parsed.score === "number") setScore(parsed.score);
        if (typeof parsed.accusationsRemaining === "number" && (parsed.accusationsRemaining as number) > 0)
          setAccusationsRemaining(parsed.accusationsRemaining as number);
        if (typeof parsed.elapsedSeconds === "number") setElapsedSeconds(parsed.elapsedSeconds as number);
        if (Array.isArray(parsed.collectedIds))
          setCollectedIds(new Set([...(parsed.collectedIds as string[]), ...INITIAL_EVIDENCE_IDS]));
        if (Array.isArray(parsed.connectedPairs))
          setConnectedPairs(new Set(parsed.connectedPairs as string[]));
        if (parsed.stress) setStress(parsed.stress as Record<string, number>);
        if (parsed.unlockedQuestions)
          setUnlockedQuestions(Object.fromEntries(
            Object.entries(parsed.unlockedQuestions as Record<string, string[]>).map(([k, v]) => [k, new Set(v)])
          ));
        if (parsed.activeSuspectId !== undefined) setActiveSuspectId(parsed.activeSuspectId as string | null);
        if (parsed.currentNodeId && typeof parsed.currentNodeId === "object" && !Array.isArray(parsed.currentNodeId))
          setCurrentNodeId(parsed.currentNodeId as Record<string, string>);
        if (Array.isArray(parsed.confessed)) setConfessed(new Set(parsed.confessed as string[]));
        if (Array.isArray(parsed.conclusions)) setConclusions(parsed.conclusions as Conclusion[]);
      }
    } catch { /**/ }

    try {
      const seen = localStorage.getItem("noir_tutorial_seen");
      if (!seen) setShowTutorial(true);
      setShowTutorialBadge(!seen);
    } catch { setShowTutorial(true); }
    // Sync state from other tabs
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STATE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Record<string, unknown>;
          if (typeof parsed.score === "number") setScore(parsed.score as number);
          if (typeof parsed.accusationsRemaining === "number") setAccusationsRemaining(parsed.accusationsRemaining as number);
          if (typeof parsed.elapsedSeconds === "number") setElapsedSeconds(parsed.elapsedSeconds as number);
          if (Array.isArray(parsed.collectedIds))
            setCollectedIds(new Set([...(parsed.collectedIds as string[]), ...INITIAL_EVIDENCE_IDS]));
          if (Array.isArray(parsed.connectedPairs))
            setConnectedPairs(new Set(parsed.connectedPairs as string[]));
        } catch { /**/ }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Persist state ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!gameHydrated) return;
    if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    persistTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
          version: GAME_STATE_VERSION,
          score, accusationsRemaining,
          elapsedSeconds: elapsedSecondsRef.current,
          collectedIds: Array.from(collectedIds),
          connectedPairs: Array.from(connectedPairs),
          stress,
          unlockedQuestions: Object.fromEntries(
            Object.entries(unlockedQuestions).map(([k, v]) => [k, Array.from(v)])
          ),
          activeSuspectId, currentNodeId,
          confessed: Array.from(confessed),
          conclusions,
        }));
        setLastSaveTime(Date.now());
      } catch { /**/ }
    }, 500);
    return () => { if (persistTimerRef.current) clearTimeout(persistTimerRef.current); };
  }, [
    gameHydrated, score, accusationsRemaining, collectedIds, connectedPairs,
    stress, unlockedQuestions, activeSuspectId, currentNodeId, confessed, conclusions,
    STATE_KEY,
  ]);

  // ── Scratchpad ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (scratchpadHydrated.current) return;
    scratchpadHydrated.current = true;
    try {
      const saved = localStorage.getItem(PAD_KEY);
      if (typeof saved === "string") setScratchpadText(saved);
    } catch { /**/ }
  }, [PAD_KEY]);

  const handleScratchpadChange = useCallback((val: string) => {
    setScratchpadText(val);
    scratchpadValueRef.current = val;
    if (scratchpadTimerRef.current) clearTimeout(scratchpadTimerRef.current);
    scratchpadTimerRef.current = setTimeout(() => {
      try { localStorage.setItem(PAD_KEY, scratchpadValueRef.current); } catch { /**/ }
    }, 500);
  }, [PAD_KEY]);

  // ── Visibility / Capacitor lifecycle ──────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onHide = () => {
      isPausedRef.current = true;
      if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    };
    const onShow = () => {
      isPausedRef.current = false;
      if (!timerIntervalRef.current && !gameResult) {
        timerIntervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") onHide(); else onShow();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onHide);

    const w = window as unknown as Record<string, unknown>;
    const cap = w["Capacitor"] as Record<string, unknown> | undefined;
    const plugins = cap?.["Plugins"] as Record<string, unknown> | undefined;
    const appPlugin = plugins?.["App"] as Record<string, unknown> | undefined;
    let pauseListener: { remove?: () => void } | undefined;
    if (typeof appPlugin?.["addListener"] === "function") {
      const addListener = appPlugin["addListener"] as (e: string, cb: () => void) => Promise<{ remove?: () => void }>;
      void addListener("pause", onHide).then((h) => { pauseListener = h; }).catch(() => {});
    }
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onHide);
      if (pauseListener?.remove) pauseListener.remove();
    };
  }, [gameResult]);

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameResult || isPausedRef.current || settingsOpen || scratchpadOpen) {
      if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
      return;
    }
    timerIntervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => { if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; } };
  }, [gameResult, settingsOpen, scratchpadOpen]);

  useEffect(() => {
    if (gameResult) return;
    const maxSeconds = (CASE?.meta?.estimated_time_minutes ?? 30) * 60;
    if (elapsedSeconds >= maxSeconds) setGameResult("lose");
  }, [elapsedSeconds, gameResult, CASE]);

  useEffect(() => {
    if (gameResult === "win") stopAllAmbient();
  }, [gameResult, stopAllAmbient]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleKey = (e: KeyboardEvent) => {
      if (showTutorial || gameResult) return;
      const tabMap: Record<string, TabId> = { "1": "case", "2": "board", "3": "suspects", "4": "notebook", "5": "conclusions", "6": "accusation" };
      const tabId = tabMap[e.key];
      if (tabId) { playClick(); setTab(tabId); setActiveSuspectId(null); return; }
      if (e.key === "Escape") {
        if (settingsOpen) setSettingsOpen(false);
        else if (scratchpadOpen) setScratchpadOpen(false);
        else if (selectedEvidenceForInspector) setSelectedEvidenceForInspector(null);
        else if (activeSuspectId) setActiveSuspectId(null);
      }
      if (e.key === "f" || e.key === "F") {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else document.exitFullscreen().catch(() => {});
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [showTutorial, gameResult, settingsOpen, scratchpadOpen, selectedEvidenceForInspector, activeSuspectId, playClick]);

  // ── Android back button ────────────────────────────────────────────────────
  const handleBackNavigation = useCallback((): boolean => {
    if (showTutorial) { setShowTutorial(false); return true; }
    if (settingsOpen) { setSettingsOpen(false); return true; }
    if (scratchpadOpen) { setScratchpadOpen(false); return true; }
    if (selectedEvidenceForInspector) { setSelectedEvidenceForInspector(null); return true; }
    if (activeSuspectId) { setActiveSuspectId(null); return true; }
    if (tab !== "case") { setTab("case"); return true; }
    if (gameResult !== null) { setGameResult(null); return true; }
    return false;
  }, [showTutorial, settingsOpen, scratchpadOpen, selectedEvidenceForInspector, activeSuspectId, tab, gameResult]);

  const handleBackNavRef = useRef(handleBackNavigation);
  useEffect(() => { handleBackNavRef.current = handleBackNavigation; }, [handleBackNavigation]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.history.pushState({ gameShell: true }, "");
    const onPop = () => {
      const handled = handleBackNavRef.current();
      if (!handled && window.history.state?.gameShell) window.history.pushState({ gameShell: true }, "");
    };
    window.addEventListener("popstate", onPop);
    const w = window as unknown as Record<string, unknown>;
    const appPlugin = ((w["Capacitor"] as Record<string, unknown>)?.[
      "Plugins"
    ] as Record<string, unknown>)?.[
      "App"
    ] as Record<string, unknown> | undefined;
    let backListener: { remove?: () => void } | undefined;
    if (typeof appPlugin?.["addListener"] === "function") {
      const addListener = appPlugin["addListener"] as (e: string, cb: () => void) => Promise<{ remove?: () => void }>;
      void addListener("backButton", () => { handleBackNavRef.current(); }).then((h) => { backListener = h; });
    }
    return () => {
      window.removeEventListener("popstate", onPop);
      if (backListener?.remove) backListener.remove();
    };
  }, []);

  // ── Toast helpers ──────────────────────────────────────────────────────────
  const pushToast = useCallback((message: string, tone: GameToast["tone"] = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, tone }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimersRef.current.delete(timer);
    }, 4000);
    toastTimersRef.current.add(timer);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  const lastWarningRef = useRef(0);
  useEffect(() => {
    if (gameResult) return;
    const maxSeconds = (CASE?.meta?.estimated_time_minutes ?? 30) * 60;
    const remaining = maxSeconds - elapsedSeconds;
    if (remaining > 0 && remaining <= 300 && remaining !== lastWarningRef.current && remaining % 60 === 0) {
      lastWarningRef.current = remaining;
      if (remaining <= 60) {
        pushToast(isAr ? `⚠️ ${Math.floor(remaining / 60)}:${(remaining % 60).toString().padStart(2, "0")} دقيقة متبقية!` : `⚠️ ${Math.floor(remaining / 60)}:${(remaining % 60).toString().padStart(2, "0")} min remaining!`, "danger");
      } else if (remaining === 300) {
        pushToast(isAr ? "⏰ 5 دقائق متبقية!" : "⏰ 5 minutes remaining!", "danger");
      }
    }
  }, [elapsedSeconds, gameResult, CASE, isAr, pushToast]);

  // ── Translation helpers ────────────────────────────────────────────────────

  const translateSuspectRole = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      const roles: Record<string, string> = {
        sus_001: "External Technical Consultant",
        sus_002: "Chief Network Security Engineer",
        sus_003: "Executive Assistant to CEO",
        sus_101: "Deputy Museum Curator",
        sus_102: "Art Restoration Expert",
        sus_103: "Museum Security Guard",
        sus_201: "Maestro & Orchestra Conductor",
        sus_202: "Understudy Soprano",
        sus_203: "Layla's Business Manager",
        sus_301: "Ibrahim's Wife",
        sus_302: "Yacht Captain",
        sus_303: "Financial Consultant",
      };
      return roles[id] ?? fallback;
    }
    return fallback;
  }, [currentLanguage]);

  const translateSuspectBio = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      const bios: Record<string, string> = {
        sus_001: "Joined two weeks ago. Elegant, confident, and remarkably professional. She always knows what to say.",
        sus_002: "Has been with TechNova for 4 years. Silent, observant, and hates external interference. He holds the server keys.",
        sus_003: "Knows every corner of the company. Attentive to details, but seemed nervous the night of the theft.",
        sus_101: "The Deputy Curator. She discovered the forgery. Passionate about art, but is there something she's hiding?",
        sus_102: "The restoration expert. He analyzed the painting and could identify the forgery. Quiet and meticulous.",
        sus_103: "The night guard. His log shows he was on patrol during the murder. Or was he?",
        sus_201: "The Maestro. A perfectionist who demands excellence. He had conflicts with Layla about her interpretation.",
        sus_202: "The understudy. Talented and ambitious. She was scheduled to replace Layla next season.",
        sus_203: "Layla's manager. He handles all contracts and finances. Recently, there were disputes over payments.",
        sus_301: "The wife. Their marriage was strained. She stood to inherit a fortune.",
        sus_302: "The Captain. He knows every corner of the yacht. Loyal to Ibrahim, but for how long?",
        sus_303: "The financial consultant. He manages Ibrahim's investments. Recently, large sums went missing.",
      };
      return bios[id] ?? fallback;
    }
    return fallback;
  }, [currentLanguage]);

  const translateMotive = useCallback((id: string, fallback?: string) => {
    if (currentLanguage === "en") {
      const motives: Record<string, string> = {
        mot_001: "Personal revenge",
        mot_002: "Corporate espionage for a competitor (Axiom Corp)",
        mot_003: "Personal financial greed",
        mot_004: "Career promotion",
        mot_101: "Revenge over threat of termination",
        mot_102: "Steal the original painting the same night",
        mot_103: "Prevent exposure of art forgery and theft",
        mot_104: "Old family feud",
        mot_201: "Artistic jealousy",
        mot_202: "Replace the prima donna to secure a lucrative contract",
        mot_203: "Cover up ticket embezzlement",
        mot_204: "Personal revenge against opera management",
        mot_301: "Inherit the billionaire's fortune",
        mot_302: "Cover up embezzlement of $500,000 after confrontation",
        mot_303: "Dispute over yacht and company ownership",
        mot_304: "Escape with a secret partner",
      };
      return motives[id] ?? fallback;
    }
    return fallback ?? "";
  }, [currentLanguage]);

  const translateMethod = useCallback((id: string, fallback?: string) => {
    if (currentLanguage === "en") {
      const methods: Record<string, string> = {
        meth_001: "Direct physical assault",
        meth_002: "Sedative in coffee and USB theft",
        meth_003: "Remote digital hack only",
        meth_004: "Slow poisoning",
        meth_101: "Stabbing from behind while victim examined forged painting, then locked room trick with nylon thread",
        meth_102: "Sedative in drink with auto-locking door",
        meth_103: "Strangling with a nylon thread",
        meth_104: "Gunshot through door gap with suppressor",
        meth_201: "Poison injection during backstage phone call",
        meth_202: "Tetrodotoxin in victim's water bottle using a precision dropper",
        meth_203: "Microphone rigged to release poisonous gas",
        meth_204: "Switching the backstage wine glass",
        meth_301: "Drowning the victim alive after strangling",
        meth_302: "Stabbing victim in his room during blackout, then using hydraulic crane to dump body at sea",
        meth_303: "Locking victim in the lower water tank",
        meth_304: "Gunshot attack",
      };
      return methods[id] ?? fallback;
    }
    return fallback ?? "";
  }, [currentLanguage]);

  const translateLocation = useCallback((id: string, fallback?: string) => {
    if (currentLanguage === "en") {
      const locations: Record<string, string> = {
        loc_001: "CEO Office",
        loc_002: "Server Room B – Basement",
        loc_003: "Main Conference Room",
        loc_004: "Outdoor Parking",
        loc_101: "Main Exhibition Hall – Heritage Museum",
        loc_102: "Museum Back Storage Room",
        loc_103: "Security Guard Room",
        loc_104: "Dr. Rashid's Office – Upper Floor",
        loc_201: "Main Stage – During Performance",
        loc_202: "Soprano's Make-up Room – Backstage",
        loc_203: "Lighting & Sound Control Room",
        loc_204: "Opera Parking Lot",
        loc_301: "Ibrahim's Bedroom – Crime Scene",
        loc_302: "Yacht Upper Deck Restaurant",
        loc_303: "Engine Room",
        loc_304: "Kitchen Pantry Storage",
      };
      return locations[id] ?? fallback;
    }
    return fallback ?? "";
  }, [currentLanguage]);

  const translateEvidenceTitle = useCallback((id: string, fallback: string) => {
    const ev = EVIDENCE?.find((e) => e.id === id);
    if (currentLanguage === "en" && ev?.title_en) return ev.title_en;
    return fallback;
  }, [currentLanguage, EVIDENCE]);

  const translateEvidenceShortDesc = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      const MAP: Record<string, string> = {
        ev_001: "A person in a dark coat enters the server room at 11:47 PM.",
        ev_002: "Found near the victim. Contains sedative trace and a lipstick mark.",
        ev_003: "A USB drive found discarded in the trash. Encrypted with custom protocol.",
        ev_004: "Emails showing Marcus was looking for a job outside the company.",
        ev_005: "An access badge for competitor Axiom Corp name S. Reyes under Sofia's desk.",
        ev_006: "Last text message: 'I know you discovered something. Come alone at 11.'",
        ev_007: "Lab report showing high concentration of Midazolam in victim's blood.",
        ev_008: "Bank wire record showing a $50,000 deposit into a Caribbean account.",
        ev_009: "Server room handle fingerprints matching Sofia Reyes.",
        ev_010: "Enhanced image confirming matching walking posture to Sofia Reyes.",
        ev_011: "Expert analysis proving the USB utilizes Axiom-exclusive encryption.",
        ev_012: "Legal registration linking ReyzConsult shell company to Axiom Corp.",
      };
      if (MAP[id]) return MAP[id];
    }
    return fallback;
  }, [currentLanguage]);

  const translateEvidenceFullDesc = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      const MAP: Record<string, string> = {
        ev_001: "CCTV footage from the main corridor showing a suspect wearing a dark coat and hood entering the server room B at 11:47 PM, matching Sofia's stature.",
        ev_002: "A coffee mug found near Alex's body. Lab analysis confirms a high dosage of Midazolam in the coffee residue, with Sofia's lipstick mark on the rim.",
        ev_003: "A 256GB secure flash drive discarded in the basement trash. Forensic analysis shows over 80GB of source code files were cloned onto it.",
        ev_004: "Email thread between Marcus and HireElite recruiter from two weeks ago.",
        ev_005: "A biometric access card for rival Axiom Corp under the name 'S. Reyes'. It was active on the night of the crime.",
        ev_006: "Last text message on the victim's phone from a burner SIM card, luring him to server room B alone at 11 PM.",
        ev_007: "Official forensic toxicology report proving Alex Peters had a massive concentration of Midazolam in his blood.",
        ev_008: "Bank wire statement showing a $50,000 deposit into an offshore account named 'ReyzConsult' two days before the crime.",
        ev_009: "Latent fingerprints lifted from the server room door handle matching Sofia Reyes.",
        ev_010: "Surgically enhanced camera footage confirming Sofia's identity with 99% accuracy.",
        ev_011: "Expert analysis by Dr. Kim showing the USB's encryption is AxiomShield v3.2.",
        ev_012: "Shell company registration proving ReyzConsult LLC is a wholly-owned subsidiary of Axiom Corp.",
      };
      if (MAP[id]) return MAP[id];
    }
    return fallback;
  }, [currentLanguage]);

  const translateEvidenceLocation = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      const MAP: Record<string, string> = {
        ev_001: "Server Room Corridor B - Camera",
        ev_002: "Server Room B - Ground near victim",
        ev_003: "Basement Trash Bin",
        ev_004: "Marcus's Office PC",
        ev_005: "Sofia's Temp Desk - Drawer underside",
        ev_006: "Victim's Personal Smartphone",
        ev_007: "Forensic Lab Report",
        ev_008: "Financial Auditing System",
        ev_009: "Server Room Door Handle",
        ev_010: "Advanced CCTV Processing Lab",
        ev_011: "Clue Connection Analysis",
        ev_012: "Clue Connection Analysis",
      };
      if (MAP[id]) return MAP[id];
    }
    return fallback;
  }, [currentLanguage]);

  const translateDialogueText = useCallback((nodeId: string, fallback: string) => {
    if (currentLanguage === "en") return DIALOGUE_TEXT_TRANSLATIONS[nodeId] || fallback;
    return fallback;
  }, [currentLanguage]);

  const translateDialogueOptionLabel = useCallback((optId: string, fallback: string) => {
    if (currentLanguage === "en") return DIALOGUE_OPTION_TRANSLATIONS[optId] || fallback;
    return fallback;
  }, [currentLanguage]);

  // ── Game logic helpers ─────────────────────────────────────────────────────
  const unlockEvidence = useCallback((id: string, silent = false) => {
    setCollectedIds((prev) => {
      if (prev.has(id)) return prev;
      const n = new Set(prev); n.add(id);
      if (!silent) {
        const ev = EVIDENCE?.find((e) => e.id === id);
        if (ev) {
          const title = translateEvidenceTitle(ev.id, ev.title);
          pushToast(isAr ? `🔓 دليل جديد: ${ev.title}` : `🔓 New Clue: ${title}`, "success");
        }
      }
      return n;
    });
  }, [pushToast, isAr, translateEvidenceTitle, EVIDENCE]);

  const unlockQuestion = useCallback((suspectId: string, questionId: string) => {
    setUnlockedQuestions((prev) => {
      const n = { ...prev };
      n[suspectId] = new Set(n[suspectId] ?? []);
      n[suspectId].add(questionId);
      return n;
    });
  }, []);

  const applyStress = useCallback((suspectId: string, delta: number) => {
    setStress((prev) => ({
      ...prev,
      [suspectId]: Math.max(0, Math.min(100, (prev[suspectId] ?? 0) + delta)),
    }));
  }, []);

  const applyReveal = useCallback((reveal: DialogueReveal | null | undefined) => {
    if (!reveal) return;
    if (reveal.suspect_id && reveal.unlocked_question_id)
      unlockQuestion(reveal.suspect_id, reveal.unlocked_question_id);
    if (reveal.ui_message) {
      const msg = isAr ? reveal.ui_message : (REVEAL_MESSAGE_TRANSLATIONS[reveal.ui_message] || reveal.ui_message);
      pushToast(`💡 ${msg}`, "info");
    }
  }, [unlockQuestion, pushToast, isAr]);

  const handleValidConnection = useCallback((aId: string, bId: string, conn: Connection) => {
    const key = pairKey(aId, bId);
    setConnectedPairs((prev) => new Set(prev).add(key));
    const caseMaxScore = CASE?.meta?.max_score ?? Infinity;
    setScore((s) => Math.min(caseMaxScore, s + (conn?.reveal_payload?.score_bonus ?? 0)));

    const p = conn?.reveal_payload;
    if (conn?.reveal_type === "new_evidence" && p?.new_evidence_id) unlockEvidence(p.new_evidence_id);
    if (conn?.reveal_type === "dialogue_unlock" && p?.suspect_id && p?.unlocked_question_id)
      unlockQuestion(p.suspect_id, p.unlocked_question_id);
    if (conn?.reveal_type === "suspect_stress_delta" && p?.suspect_id && p?.stress_delta)
      applyStress(p.suspect_id, p.stress_delta);

    if (p?.ui_message) {
      const msg = isAr ? p.ui_message : (REVEAL_MESSAGE_TRANSLATIONS[p.ui_message] || p.ui_message);
      setConclusions((prev) => [...prev, { id: Math.random().toString(36).slice(2), message: msg, timestamp: Date.now() }]);
    }

    for (const ev of EVIDENCE ?? []) {
      const cond = ev?.unlock_condition;
      if (
        cond?.type === "board_connection" && cond.required_pair &&
        pairKey(cond.required_pair[0], cond.required_pair[1]) === key
      ) unlockEvidence(ev.id);
    }
  // CASE is stable for the component lifecycle; included to satisfy the linter
  }, [unlockEvidence, unlockQuestion, applyStress, isAr, EVIDENCE, CASE]);

  const isOptionAvailable = useCallback((suspectId: string, opt: DialogueOption): boolean => {
    const meetsEvidence = (opt?.requires_evidence_ids ?? []).every((id) => collectedIds.has(id));
    const meetsPairs = (opt?.requires_connection_pairs ?? []).every((pair) =>
      connectedPairs.has(pairKey(pair[0], pair[1]))
    );
    if (!meetsEvidence || !meetsPairs) return false;
    if (!opt.is_locked) return true;
    if (unlockedQuestions[suspectId]?.has(opt.id)) return true;
    return (opt.requires_evidence_ids?.length ?? 0) > 0 || (opt.requires_connection_pairs?.length ?? 0) > 0;
  }, [collectedIds, connectedPairs, unlockedQuestions]);

  const chooseOption = useCallback((suspect: Suspect, opt: DialogueOption) => {
    if (opt.stress_delta) applyStress(suspect.id, opt.stress_delta);
    applyReveal(opt.reveals);
    if (opt.next_node_id === "_EXIT_TO_BOARD") { setActiveSuspectId(null); return; }
    if (opt.next_node_id === "_PROCEED_TO_ACCUSATION") {
      setActiveSuspectId(null); setTab("accusation");
      pushToast(isAr ? "⚖️ حان وقت الاتهام الرسمي." : "⚖️ Time for formal accusation.", "info");
      return;
    }
    const nextNode = suspect?.dialogue_tree?.nodes?.[opt.next_node_id];
    if (!nextNode) {
      setCurrentNodeId((prev) => ({ ...prev, [suspect.id]: suspect?.dialogue_tree?.fallback_node_id ?? "" }));
      return;
    }
    if (nextNode.auto_unlocks_evidence_id) unlockEvidence(nextNode.auto_unlocks_evidence_id);
    applyReveal(nextNode.reveals);
    if (nextNode.is_confession_node && !confessed.has(suspect.id)) {
      setConfessed((prev) => new Set(prev).add(suspect.id));
      setScore((s) => s + 100);
      const name = isAr ? suspect.name : (suspect.name_en || suspect.name);
      pushToast(isAr ? `💥 ${name} اعترفت! +100` : `💥 ${name} confessed! +100`, "success");
    }
    setCurrentNodeId((prev) => ({ ...prev, [suspect.id]: opt.next_node_id }));
  }, [applyStress, applyReveal, unlockEvidence, confessed, pushToast, isAr]);

  const examineLockedEvidence = useCallback((ev: EvidenceItem) => {
    const cond = ev?.unlock_condition;
    if (!cond) return;
    const title = translateEvidenceTitle(ev.id, ev.title);
    if (cond.type === "scene_hotspot") {
      unlockEvidence(ev.id, true);
      pushToast(isAr ? `🔍 ${cond.description} — تم العثور على: ${ev.title}` : `🔍 Found: ${title}`, "success");
    } else {
      pushToast(isAr ? `🔒 ${cond.description}` : `🔒 ${cond.description}`, "info");
    }
  }, [unlockEvidence, pushToast, isAr, translateEvidenceTitle]);

  const restartGame = useCallback(() => {
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    try {
      [STATE_KEY, PAD_KEY].forEach((k) => localStorage.removeItem(k));
    } catch { /**/ }
    setBoardSessionKey((k) => k + 1);
    setScore(CASE?.player_state_defaults?.score ?? 1000);
    setAccusationsRemaining(CASE?.player_state_defaults?.accusations_remaining ?? 3);
    setElapsedSeconds(0);
    setCollectedIds(new Set(INITIAL_EVIDENCE_IDS));
    setConnectedPairs(new Set());
    setStress(Object.fromEntries(SUSPECTS.map((s) => [s.id, s.stress_meter?.initial_value ?? 0])));
    setUnlockedQuestions(Object.fromEntries(SUSPECTS.map((s) => [s.id, new Set<string>()])));
    setCurrentNodeId(Object.fromEntries(SUSPECTS.map((s) => [s.id, s.dialogue_tree?.initial_node_id ?? ""])));
    setActiveSuspectId(null);
    setConfessed(new Set());
    setToasts([]);
    setConclusions([]);
    setScratchpadText("");
    setGameResult(null);
    setTab("case");
  }, [CASE, INITIAL_EVIDENCE_IDS, SUSPECTS, STATE_KEY, PAD_KEY]);

  // ── Computed values ────────────────────────────────────────────────────────
  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  const timerIsUrgent = elapsedSeconds > 0 && (CASE?.meta?.estimated_time_minutes ?? 30) * 60 - elapsedSeconds < 120;

  const totalPossibleConnections = useMemo(() => {
    const pairs = new Set<string>();
    for (const ev of EVIDENCE) for (const conn of ev.connections) pairs.add(pairKey(ev.id, conn.connects_to_id));
    return pairs.size;
  }, [EVIDENCE]);

  const progressPct = useMemo(() => {
    const earnedEvidence = Math.max(0, collectedIds.size - INITIAL_EVIDENCE_IDS.length);
    const unlockable = EVIDENCE.length - INITIAL_EVIDENCE_IDS.length;
    const denom = unlockable + totalPossibleConnections;
    if (denom === 0) return 0;
    return Math.min(100, Math.round(((earnedEvidence + connectedPairs.size) / denom) * 100));
  }, [collectedIds, connectedPairs, totalPossibleConnections, EVIDENCE, INITIAL_EVIDENCE_IDS]);

  const boardItems = useMemo(
    () => EVIDENCE.map((e) => ({ ...e, is_locked: !collectedIds.has(e.id) })),
    [EVIDENCE, collectedIds]
  );

  const rating = useMemo(() => {
    if (gameResult !== "win") return null;
    const criteria = CASE?.solution?.rating_criteria ?? [];
    return criteria.find((r) => score >= (r?.condition?.min_score ?? Infinity)) ?? criteria.at(-1) ?? null;
  }, [gameResult, score, CASE]);

  const decisiveEvidenceOptions = useMemo(
    () => EVIDENCE.filter((e) => collectedIds.has(e.id)),
    [EVIDENCE, collectedIds]
  );

  const translateRatingLabel = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      if (id === "perfect") return "First-Class Detective!";
      if (id === "good") return "Case Closed";
      if (id === "solved") return "Justice Served";
    }
    return fallback;
  }, [currentLanguage]);

  const translateRatingMessage = useCallback((id: string, fallback: string) => {
    if (currentLanguage === "en") {
      if (id === "perfect") return "You solved the case with exceptional precision while maintaining a pristine score.";
      if (id === "good") return "You reached the correct solution. With a bit more focus, you could have solved it even faster.";
      if (id === "solved") return "You reached the solution in the end! Investigation sometimes takes its time.";
    }
    return fallback;
  }, [currentLanguage]);

  const winExplanation = currentLanguage === "en"
    ? "Sophia Reyes is an operative for rival Axiom Corp. Recruited specifically and infiltrated TechNova under a consultant cover. She obtained legitimate internal access from Lena in good faith. On the night of the incident, Alex discovered her unauthorized access. She sent him an anonymous text luring him to the server room. She prepared a coffee laced with Midazolam. After he lost consciousness, she cloned the entire codebase onto a hardware-encrypted USB using AxiomShield v3.2. A $50,000 payment was deposited into her shell account (ReyzConsult) two days prior."
    : (CASE?.solution?.full_explanation ?? "");

  const handleTypewriterTick = useCallback(() => { playTypewriterTick(); }, [playTypewriterTick]);
  const handleTypewriterComplete = useCallback(() => { resetTypewriterTick(); }, [resetTypewriterTick]);
  const typedExplanation = useTypewriter(gameResult === "win" ? winExplanation : "", 20, handleTypewriterTick, handleTypewriterComplete);

  // ── Win/lose callbacks for AccusationModal ────────────────────────────────
  const handleWin = useCallback(() => {
    setGameResult("win");
    const criteria = CASE?.solution?.rating_criteria ?? [];
    const matched = criteria.find((r) => score >= (r?.condition?.min_score ?? Infinity)) ?? criteria.at(-1) ?? null;
    const stars = matched?.stars ?? 1;
    markCaseCompleted(caseId, stars, score);
    const colors = ["#D4944A", "#22c55e", "#3B82F6", "#EF4444", "#F59E0B", "#8B5CF6", "#EC4899"];
    const pieces = Array.from({ length: 60 }, () => ({
      x: Math.random() * 100, y: -10 - Math.random() * 20,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360, speed: 0.3 + Math.random() * 0.5,
    }));
    setConfettiPieces(pieces);
    setTimeout(() => setConfettiPieces(null), 4000);
  }, [CASE, caseId, score]);

  const handleWrongAccusation = useCallback(() => {
    const newAcc = accusationsRemaining - 1;
    setAccusationsRemaining(newAcc);
    setScore((s) => Math.max(0, s - (CASE?.meta?.penalty_wrong_accusation_pts ?? 0)));
    pushToast(
      isAr
        ? `❌ اتهام خاطئ! -${CASE?.meta?.penalty_wrong_accusation_pts ?? 0} نقطة. محاولات متبقية: ${newAcc}`
        : `❌ Wrong accusation! -${CASE?.meta?.penalty_wrong_accusation_pts ?? 0} pts. Remaining: ${newAcc}`,
      "danger"
    );
    if (newAcc <= 0) setGameResult("lose");
  }, [accusationsRemaining, CASE, isAr, pushToast]);

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div
      className="w-full min-h-screen block overflow-x-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      style={{ background: "var(--noir-bg, #111310)" }}
    >
      <div
        className="flex flex-col overflow-hidden select-none relative pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        style={{
          height: "100dvh",
          background: "var(--noir-bg, #111310)",
          fontFamily: "var(--font-cairo), 'Cairo', 'Noto Sans Arabic', system-ui, sans-serif",
          maxWidth: 768,
          margin: "0 auto",
        }}
      >
        {/* Ambient background glow */}
        <motion.div
          animate={{ opacity: [0.08, 0.15, 0.08] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at 50% 20%, rgba(212,148,74,0.04) 0%, transparent 70%)",
            zIndex: 0,
          }}
        />

        {/* Cinematic overlays */}
        <div className="film-grain" aria-hidden="true" />
        <div className="scan-lines" aria-hidden="true" />
        <div className="absolute inset-0 pointer-events-none z-[1]" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="dust-mote"
              style={{
                left: `${10 + (i * 18) % 80}%`,
                top: `${50 + (i * 10) % 40}%`,
                animationDelay: `${i * 1.5}s`,
                animationDuration: `${7 + (i % 4) * 3}s`,
              }}
            />
          ))}
        </div>
        <div className="desk-lamp-glow" style={{ opacity: 0.5 }} />
        {/* Vignette */}
        <div
          className="absolute inset-0 pointer-events-none z-[5]"
          style={{ background: "radial-gradient(circle at center, transparent 35%, var(--noir-overlay, rgba(0,0,0,0.55)) 100%)" }}
          aria-hidden="true"
        />

        {/* Scratchpad FAB */}
        <button
          onClick={() => { playClick(); setScratchpadOpen(true); }}
          className="fixed z-[55] flex items-center justify-center transition-transform active:scale-90"
          aria-hidden={gameResult !== null || scratchpadOpen}
          style={{
            bottom: 72, left: 16, width: 48, height: 48, borderRadius: "50%",
            background: "linear-gradient(135deg,var(--noir-btn-dark-bg, #2c1a00),var(--noir-btn-dark-hover, #1a0f00))",
            border: "1.5px solid rgba(245,166,35,0.6)",
            color: "var(--noir-accent, #D4944A)", fontSize: 20, cursor: "pointer",
            boxShadow: "0 4px 20px rgba(0,0,0,0.7), 0 0 12px rgba(245,166,35,0.2)",
            pointerEvents: gameResult !== null ? "none" : "auto",
            opacity: gameResult !== null ? 0 : 1,
            transition: "opacity 0.3s ease",
          }}
          aria-label="فتح مفكرة المحقق"
        >✏️</button>

        {/* ── Settings Sheet ── */}
        <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
          <SheetContent
            side={isAr ? "right" : "left"}
            className="w-full max-w-sm"
            style={{
              background: "var(--noir-bg-alt, #16100C)",
              borderLeft: isAr ? "1.5px solid var(--noir-border, rgba(245,166,35,0.3))" : "none",
              borderRight: !isAr ? "1.5px solid var(--noir-border, rgba(245,166,35,0.3))" : "none",
              color: "var(--noir-text-secondary, #E5E7EB)",
              padding: 0,
              fontFamily: "var(--font-cairo), 'Cairo', system-ui, sans-serif",
              display: "flex", flexDirection: "column", zIndex: 100,
              overflowY: "auto",
              overscrollBehavior: "contain",
            }}
          >
            <motion.div
              initial={{ opacity: 0, x: isAr ? 40 : -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              style={{ display: "flex", flexDirection: "column", minHeight: "100%", flex: 1, gap: "12px", padding: "24px 20px" }}
            >
              {/* Decorative header */}
              <div
                className="absolute top-0 left-0 right-0 h-[2px] rounded-full"
                style={{
                  background: "linear-gradient(90deg, transparent, rgba(212,148,74,0.5), transparent)",
                }}
              />

              <SheetHeader className="mb-1">
                <SheetTitle className="text-right font-bold flex items-center gap-2" style={{ color: "var(--noir-accent, #D4944A)", fontSize: 18 }} dir={isAr ? "rtl" : "ltr"}>
                  ⚙️ {t("settings_title")}
                </SheetTitle>
                <p className="font-mono" style={{ color: "#6B7280", fontSize: 9, letterSpacing: "0.06em" }}>
                  {isAr ? "إعدادات المحقق" : "DETECTIVE PREFERENCES"}
                </p>
              </SheetHeader>

              <div className="flex-1 flex flex-col gap-5" dir={isAr ? "rtl" : "ltr"}>
                {/* Section: Language */}
                <div className="flex items-center gap-2 mb-1">
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,148,74,0.2), transparent)" }} />
                  <span className="font-mono font-bold" style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.12em" }}>
                    {isAr ? "اللغة" : "LANGUAGE"}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(270deg, rgba(212,148,74,0.2), transparent)" }} />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-[#D4944A]">{t("language_select")}</label>
                  <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl border" style={{ background: "var(--noir-overlay, rgba(0,0,0,0.55))", borderColor: "var(--noir-divider, rgba(255,255,255,0.04))" }}>
                    {(["ar", "en"] as const).map((lang) => (
                      <motion.button
                        key={lang}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => changeLanguage(lang)}
                        className="py-2 px-3 rounded-lg text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: currentLanguage === lang ? "rgba(212,148,74,0.12)" : "transparent",
                          border: currentLanguage === lang ? "1px solid rgba(212,148,74,0.3)" : "1px solid transparent",
                          color: currentLanguage === lang ? "var(--noir-accent, #D4944A)" : "var(--noir-text-muted, #7A7470)",
                          cursor: "pointer",
                        }}
                      >{lang === "ar" ? "العربية" : "English"}</motion.button>
                    ))}
                  </div>
                </div>

                {/* Section: Audio */}
                <div className="flex items-center gap-2 mt-2 mb-1">
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,148,74,0.2), transparent)" }} />
                  <span className="font-mono font-bold" style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.12em" }}>
                    {isAr ? "الصوت" : "AUDIO"}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(270deg, rgba(212,148,74,0.2), transparent)" }} />
                </div>
                {[
                  { label: t("audio_toggle"), sub: "Music, UI and click sounds", val: isAudioOn, fn: toggleAudio },
                  { label: t("vibration_toggle"), sub: "Device tactile response", val: vibration, fn: toggleVibration },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between p-3 rounded-xl border" style={{ background: "var(--noir-ghost, rgba(0,0,0,0.08))", borderColor: "var(--noir-border, rgba(255,255,255,0.05))" }}>
                    <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                      <span className="text-sm font-semibold" style={{ color: "var(--noir-text-secondary, #E5E7EB)" }}>{row.label}</span>
                      <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #6B7280)" }}>{row.sub}</span>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={row.fn}
                      className="rounded-full p-1 transition-colors duration-200 focus:outline-none flex items-center"
                      style={{
                        width: 48, height: 26,
                        backgroundColor: row.val ? "var(--noir-accent, #D4944A)" : "var(--noir-divider-strong, rgba(255,255,255,0.08))",
                        cursor: "pointer",
                        justifyContent: row.val ? "flex-end" : "flex-start",
                        boxShadow: row.val ? "0 0 12px rgba(212,148,74,0.25)" : "none",
                      }}
                      role="switch" aria-checked={row.val}
                    >
                      <motion.div
                        layout
                        transition={{ type: "spring", stiffness: 500, damping: 25 }}
                        className="rounded-full shadow-md"
                        style={{ width: 20, height: 20, background: row.val ? "#fff" : "#666", margin: "0 2px" }}
                      />
                    </motion.button>
                  </div>
                ))}

                {/* Section: Display */}
                <div className="flex items-center gap-2 mb-1">
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,148,74,0.2), transparent)" }} />
                  <span className="font-mono font-bold" style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.12em" }}>
                    {isAr ? "المظهر" : "DISPLAY"}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(270deg, rgba(212,148,74,0.2), transparent)" }} />
                </div>
                {/* Theme */}
                <div className="flex items-center justify-between p-3 rounded-xl border" style={{ background: "var(--noir-ghost, rgba(0,0,0,0.08))", borderColor: "var(--noir-border, rgba(255,255,255,0.05))" }}>
                  <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                    <span className="text-sm font-semibold" style={{ color: "var(--noir-text-secondary, #E5E7EB)" }}>{t("theme_select")}</span>
                    <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #6B7280)" }}>{theme === "dark" ? t("theme_dark") : t("theme_light")}</span>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={toggleTheme}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors"
                    style={{ background: "var(--noir-ghost)", borderColor: "var(--noir-border, rgba(245,166,35,0.3))", color: "var(--noir-accent, #D4944A)", cursor: "pointer" }}
                  >{theme === "dark" ? "🌙" : "☀️"}</motion.button>
                </div>

                {/* Section: Actions */}
                <div className="flex items-center gap-2 mt-2 mb-1">
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,148,74,0.2), transparent)" }} />
                  <span className="font-mono font-bold" style={{ color: "#6B7280", fontSize: 8, letterSpacing: "0.12em" }}>
                    {isAr ? "الإجراءات" : "ACTIONS"}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "linear-gradient(270deg, rgba(212,148,74,0.2), transparent)" }} />
                </div>
                {/* Exit to case select */}
                <motion.button
                  whileHover={{ scale: 1.01, background: "rgba(239,68,68,0.08)" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { playClick(); setSettingsOpen(false); onExitToSelect(); }}
                  className="flex items-center justify-between p-3 rounded-xl border transition-colors"
                  style={{ background: "rgba(200,64,64,0.04)", borderColor: "rgba(200,64,64,0.2)", cursor: "pointer", width: "100%", textAlign: isAr ? "right" : "left" }}
                >
                  <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                    <span className="text-sm font-semibold" style={{ color: "var(--noir-danger, #C84040)" }}>🗂 {isAr ? "العودة لقائمة القضايا" : "Back to Case Select"}</span>
                    <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #6B7280)" }}>{isAr ? "يحفظ تقدمك تلقائياً" : "Your progress is auto-saved"}</span>
                  </div>
                </motion.button>

                {/* Reset single case */}
                <motion.button
                  whileHover={{ scale: 1.01, background: "rgba(200,64,64,0.06)" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { playClick(); clearCaseProgress(caseId); setSettingsOpen(false); setBoardSessionKey((k) => k + 1); window.location.reload(); }}
                  className="flex items-center justify-between p-3 rounded-xl border transition-colors"
                  style={{ background: "rgba(200,64,64,0.02)", borderColor: "rgba(200,64,64,0.12)", cursor: "pointer", width: "100%", textAlign: isAr ? "right" : "left" }}
                >
                  <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                    <span className="text-sm font-semibold" style={{ color: "rgba(200,64,64,0.6)" }}>🔄 {isAr ? "إعادة تعيين القضية" : "Reset This Case"}</span>
                    <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #6B7280)" }}>{isAr ? "مسح كل التقدم في هذه القضية" : "Erase all progress for this case"}</span>
                  </div>
                </motion.button>

                {/* Tutorial */}
                <motion.button
                  whileHover={{ scale: 1.01, background: "var(--noir-ghost-hover, rgba(255,255,255,0.04))" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { playClick(); setSettingsOpen(false); setTimeout(() => setShowTutorial(true), 300); }}
                  className="flex items-center justify-between p-3 rounded-xl border transition-colors"
                  style={{ background: "var(--noir-ghost)", borderColor: "var(--noir-border, rgba(255,255,255,0.08))", cursor: "pointer", width: "100%", textAlign: isAr ? "right" : "left" }}
                >
                  <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                    <span className="text-sm font-semibold" style={{ color: "var(--noir-accent, #D4944A)" }}>📖 {t("tutorial_show")}</span>
                    <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #6B7280)" }}>{isAr ? "أعد مشاهدة الدليل التعليمي" : "Revisit the game tutorial"}</span>
                  </div>
                </motion.button>

                {/* Fullscreen */}
                <motion.button
                  whileHover={{ scale: 1.01, background: "var(--noir-ghost-hover, rgba(255,255,255,0.04))" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { playClick(); if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen().catch(() => {}); }}
                  className="flex items-center justify-between p-3 rounded-xl border transition-colors"
                  style={{ background: "var(--noir-ghost)", borderColor: "var(--noir-border, rgba(255,255,255,0.08))", cursor: "pointer", width: "100%", textAlign: isAr ? "right" : "left" }}
                >
                  <div className="flex flex-col" dir={isAr ? "rtl" : "ltr"}>
                    <span className="text-sm font-semibold" style={{ color: "var(--noir-text-secondary, #B8B4AE)" }}>⛶ {isAr ? "ملء الشاشة" : "Fullscreen"}</span>
                    <span className="text-[10px]" style={{ color: "var(--noir-text-muted, #7A7470)" }}>{isAr ? "تكبير لعرض كامل" : "Expand to full screen"}</span>
                  </div>
                </motion.button>
              </div>

              <div className="flex flex-col items-center text-[10px] font-mono mt-auto pt-4 gap-1" style={{ borderTop: "1px solid var(--noir-divider, rgba(255,255,255,0.04))", color: "var(--noir-text-muted, #7A7470)" }}>
                <span>UNVEILED TRUTH v1.2.0</span>
                {lastSaveTime && (
                  <span style={{ color: "var(--noir-text-muted, #7A7470)", fontSize: 9 }}>
                    💾 {isAr ? "آخر حفظ" : "Saved"}: {new Date(lastSaveTime).toLocaleTimeString(isAr ? "ar-SA" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </div>
            </motion.div>
          </SheetContent>
        </Sheet>

        {/* Scratchpad Sheet */}
        <Sheet open={scratchpadOpen} onOpenChange={setScratchpadOpen}>
          <SheetContent side="bottom" className="w-full max-w-md mx-auto"
            style={{ background: "var(--noir-bg-alt, #16100C)", border: "1px solid var(--noir-border, rgba(245,166,35,0.3))", borderRadius: "16px 16px 0 0", padding: "20px 20px 32px", fontFamily: "var(--font-cairo), 'Cairo', system-ui, sans-serif" }}
          >
            <SheetHeader className="mb-3">
              <SheetTitle className="text-right font-bold" style={{ color: "var(--noir-accent, #D4944A)", fontSize: 15 }} dir={isAr ? "rtl" : "ltr"}>
                {t("scratchpad_title")}
              </SheetTitle>
            </SheetHeader>
            <textarea
              dir={isAr ? "rtl" : "ltr"} value={scratchpadText}
              onChange={(e) => handleScratchpadChange(e.target.value)}
              placeholder={t("scratchpad_placeholder")} className="w-full rounded-xl resize-none leading-relaxed" rows={10}
              style={{ background: "var(--noir-ghost, rgba(255,255,255,0.04))", border: "1px solid var(--noir-border, rgba(245,166,35,0.25))", color: "var(--noir-text-secondary, #E5E7EB)", fontSize: 14, padding: "14px", fontFamily: "inherit", outline: "none" }}
            />
            <p className="text-right font-mono mt-2" style={{ color: "var(--noir-text-muted, #4B5563)", fontSize: 10 }} dir={isAr ? "rtl" : "ltr"}>{t("scratchpad_autosave")}</p>
          </SheetContent>
        </Sheet>

        {/* ── AAA Header ── */}
        <header
          className="flex items-center justify-between px-4 py-3 flex-shrink-0 dashboard-header"
          style={{ zIndex: 30 }}
        >
          {/* Left cluster: settings + score */}
          <div className="flex items-center gap-3">
            {/* Settings button */}
            <motion.button
              whileHover={{ scale: 1.06, boxShadow: "0 0 20px rgba(212,148,74,0.18)" }}
              whileTap={{ scale: 0.86 }}
              onClick={() => { playClick(); setSettingsOpen(true); }}
              className="flex items-center justify-center rounded-[14px] glass-panel-02 transition-shadow"
              style={{
                width: 44, height: 44,
                border: "1px solid rgba(212,148,74,0.22)",
                color: "#D4944A", cursor: "pointer", position: "relative",
                flexShrink: 0,
              }}
              aria-label={t("settings_title")}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="2.2" stroke="#D4944A" strokeWidth="1.4"/>
                <path d="M9 1.5v1.5M9 15v1.5M1.5 9H3M15 9h1.5M3.6 3.6l1.1 1.1M13.3 13.3l1.1 1.1M3.6 14.4l1.1-1.1M13.3 4.7l1.1-1.1"
                  stroke="#D4944A" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {showTutorialBadge && (
                <motion.span
                  animate={{ scale: [1, 1.4, 1], opacity: [1, 0.7, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                  style={{
                    position: "absolute", top: -3, right: -3, width: 10, height: 10,
                    borderRadius: "50%", background: "#E0304C",
                    border: "1.5px solid rgba(4,4,8,0.95)",
                    boxShadow: "0 0 8px rgba(224,48,76,0.55)",
                  }}
                />
              )}
            </motion.button>

            {/* Score + timer cluster */}
            <div className="flex flex-col items-start gap-0.5">
              {/* Score value */}
              <motion.div
                key={score}
                initial={{ y: -4, opacity: 0.6 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.22 }}
                className="flex items-baseline gap-1"
              >
                <span className="font-mono font-black" style={{ color: "#D4944A", fontSize: 17, letterSpacing: "-0.01em", lineHeight: 1 }}>
                  {score.toString().padStart(4, "0")}
                </span>
                <span className="font-mono" style={{ color: "rgba(212,148,74,0.42)", fontSize: 7.5, letterSpacing: "0.08em" }}>
                  {isAr ? "نق" : "PTS"}
                </span>
              </motion.div>

              {/* Timer + accusations row */}
              <div className="flex items-center gap-3">
                <motion.span
                  animate={timerIsUrgent && !gameResult ? { color: ["#E0304C", "#FF4D6A", "#E0304C"] } : {}}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="font-mono"
                  style={{ color: timerIsUrgent && !gameResult ? "#E0304C" : "rgba(176,172,164,0.38)", fontSize: 9.5, fontWeight: timerIsUrgent ? 700 : 400, letterSpacing: "0.04em" }}
                >
                  {timerIsUrgent ? "⚡" : "◷"} {formatTime(elapsedSeconds)}
                </motion.span>
                <span className="font-mono" style={{
                  color: accusationsRemaining <= 1 ? "rgba(224,48,76,0.80)" : "rgba(176,172,164,0.38)",
                  fontSize: 9.5, letterSpacing: "0.03em",
                }}>
                  ⚖ ×{accusationsRemaining}
                </span>
              </div>
            </div>
          </div>

          {/* Right cluster: case title + scratchpad */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div dir={isAr ? "rtl" : "ltr"} className="text-right min-w-0">
              <h1 className="font-semibold tracking-tight text-balance leading-tight truncate" style={{ color: "#F0EBE2", fontSize: 13.5, maxWidth: 148 }}>
                {isAr ? CASE?.meta?.title : (CASE?.meta?.title_en || CASE?.meta?.title)}
              </h1>
              {/* Difficulty pips */}
              <div className="flex items-center gap-1.5 justify-end mt-0.5">
                <span className="font-mono" style={{ color: "rgba(176,172,164,0.28)", fontSize: 7.5, letterSpacing: "0.08em" }}>
                  {isAr ? "الصعوبة" : "DIFF"}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <motion.span
                      key={i}
                      animate={i < (CASE?.meta?.difficulty_score ?? 1) ? { opacity: [0.6, 1, 0.6] } : {}}
                      transition={{ duration: 2 + i * 0.5, repeat: Infinity, delay: i * 0.3 }}
                      style={{
                        width: 4, height: 4, borderRadius: "50%", display: "inline-block",
                        background: i < (CASE?.meta?.difficulty_score ?? 1)
                          ? "radial-gradient(circle, #EDAA5C, #D4944A)"
                          : "rgba(255,255,255,0.06)",
                        boxShadow: i < (CASE?.meta?.difficulty_score ?? 1) ? "0 0 4px rgba(212,148,74,0.50)" : "none",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Scratchpad quick-access */}
            <motion.button
              whileHover={{ scale: 1.06, boxShadow: "0 0 16px rgba(212,148,74,0.14)" }}
              whileTap={{ scale: 0.86 }}
              onClick={() => { playClick(); setScratchpadOpen(true); }}
              className="flex items-center justify-center rounded-[14px] glass-panel-02 flex-shrink-0"
              style={{ width: 44, height: 44, border: "1px solid rgba(212,148,74,0.18)", cursor: "pointer" }}
              aria-label={t("scratchpad_title")}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="12" height="12" rx="2.5" stroke="#D4944A" strokeWidth="1.3" strokeOpacity="0.75"/>
                <path d="M5 5.5h6M5 8h6M5 10.5h4" stroke="#D4944A" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.65"/>
              </svg>
            </motion.button>
          </div>
        </header>

        {/* ── AAA Progress bar ── */}
        <div
          className="flex-shrink-0 px-4 py-2"
          style={{
            background: "linear-gradient(180deg, rgba(4,4,8,0.97) 0%, rgba(4,4,8,0.94) 100%)",
            borderBottom: "1px solid rgba(255,255,255,0.03)",
            zIndex: 25,
          }}
          dir={isAr ? "rtl" : "ltr"}
        >
          {/* Label row */}
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono" style={{ color: "rgba(176,172,164,0.45)", fontSize: 9, letterSpacing: "0.10em" }}>
              {isAr ? "رتبة:" : "RANK:"}{"  "}
              <span className="font-bold" style={{ color: "#D4944A" }}>
                {getDetectiveTitle(score >= 1100 ? 3 : score >= 850 ? 2 : 1, currentLanguage)}
              </span>
            </span>
            <motion.span
              key={progressPct}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-mono font-black"
              style={{ color: progressPct >= 80 ? "#22c55e" : "#D4944A", fontSize: 10.5, letterSpacing: "0.06em" }}
            >
              {progressPct}%
            </motion.span>
          </div>
          {/* Track */}
          <div className="w-full rounded-full relative" style={{ height: 4, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.03)" }}>
            <motion.div
              className="h-full rounded-full progress-bar-neon"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: progressPct >= 80
                  ? "linear-gradient(90deg, #22c55e, #4ade80)"
                  : "linear-gradient(90deg, #AA7030, #D4944A, #EDAA5C)",
                boxShadow: `0 0 8px ${progressPct >= 80 ? "rgba(34,197,94,0.40)" : "rgba(212,148,74,0.40)"}`,
              }}
            />
          </div>
        </div>

        {/* ── AAA Tab bar ── */}
        <nav
          className="flex flex-shrink-0 overflow-x-auto snap-x flex-nowrap"
          style={{
            background: "linear-gradient(180deg, rgba(4,4,8,0.98) 0%, rgba(6,6,12,0.97) 100%)",
            borderBottom: "1px solid rgba(212,148,74,0.10)",
            zIndex: 30,
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
          }}
          role="tablist" aria-label="أقسام التحقيق" dir={isAr ? "rtl" : "ltr"}
        >
          {TABS.map((tItem) => {
            const active = tab === tItem.id;
            return (
              <motion.button
                key={tItem.id}
                role="tab"
                aria-selected={active}
                whileTap={{ scale: 0.90 }}
                onClick={() => { playClick(); setTab(tItem.id); setActiveSuspectId(null); }}
                className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5 snap-center relative"
                style={{
                  minWidth: "72px",
                  flex: "1 1 auto",
                  minHeight: 50,
                  background: active ? "rgba(212,148,74,0.04)" : "none",
                  border: "none",
                  color: active ? "#D4944A" : "rgba(176,172,164,0.38)",
                  cursor: "pointer",
                  transition: "color 0.22s ease, background 0.22s ease",
                }}
              >
                {/* Active tab glow spotlight */}
                {active && (
                  <motion.div
                    layoutId="tab-glow"
                    transition={{ type: "spring", stiffness: 400, damping: 28 }}
                    style={{
                      position: "absolute", inset: 0,
                      background: "linear-gradient(180deg, rgba(212,148,74,0.06) 0%, transparent 100%)",
                      pointerEvents: "none",
                    }}
                  />
                )}
                {/* Bottom indicator */}
                {active && (
                  <motion.div
                    layoutId="tab-indicator"
                    transition={{ type: "spring", stiffness: 400, damping: 28 }}
                    style={{
                      position: "absolute", bottom: 0,
                      left: 8, right: 8, height: 2,
                      borderRadius: "2px 2px 0 0",
                      background: "linear-gradient(90deg, transparent, #D4944A, transparent)",
                      boxShadow: "0 0 8px rgba(212,148,74,0.50)",
                    }}
                  />
                )}

                {/* Icon */}
                <motion.span
                  animate={active ? { scale: [1, 1.12, 1] } : {}}
                  transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
                  style={{ fontSize: 15, opacity: active ? 1 : 0.38, filter: active ? "drop-shadow(0 0 4px rgba(212,148,74,0.55))" : "none" }}
                  aria-hidden="true"
                >
                  {tItem.icon}
                </motion.span>

                {/* Label */}
                <span
                  className="font-mono"
                  style={{ fontSize: 8.5, fontWeight: active ? 700 : 400, letterSpacing: active ? "0.05em" : "0.02em", lineHeight: 1 }}
                >
                  {t(`tab_${tItem.id}`)}
                </span>

                {/* Evidence count badge */}
                {(tItem.id === "notebook" && EVIDENCE.length > 0) && (
                  <motion.span
                    key={collectedIds.size}
                    initial={{ scale: 1.6, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                    style={{
                      position: "absolute", top: 3,
                      [isAr ? "left" : "right"]: 8,
                      background: "linear-gradient(135deg, #D4944A, #EDAA5C)",
                      color: "#020205",
                      borderRadius: 999, fontSize: 7, fontWeight: 900,
                      padding: "1px 4.5px", minWidth: 16, textAlign: "center", lineHeight: "14px",
                      boxShadow: "0 2px 8px rgba(212,148,74,0.45)",
                    }}
                  >
                    {collectedIds.size}
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* ── Board tab (always mounted) ── */}
        <div className="flex-1 flex-col overflow-hidden"
          style={{ display: tab === "board" ? "flex" : "none", minHeight: 0 }}
          role="tabpanel" aria-label="لوحة الأدلة"
        >
          <Suspense fallback={null}>
            <EvidenceBoard
              key={`${CASE?.id}-${boardSessionKey}`}
              boardStorageKey={BOARD_KEY}
              items={boardItems}
              connectedPairs={connectedPairs}
              onValidConnection={handleValidConnection}
              onInvalidConnection={() => triggerHaptic()}
              translateEvidenceTitle={translateEvidenceTitle}
              translateEvidenceShortDesc={translateEvidenceShortDesc}
              translateEvidenceFullDesc={translateEvidenceFullDesc}
              translateEvidenceLocation={translateEvidenceLocation}
            />
          </Suspense>
        </div>

        {/* ── Case File tab ── */}
        {tab === "case" && (
          <CaseOverview
            caseData={CASE}
            currentLanguage={currentLanguage}
            t={t}
            onStartInvestigation={() => { playClick(); setTab("board"); }}
          />
        )}

        {/* ── Suspects tab ── */}
        {tab === "suspects" && (
          <SuspectsSection
            suspects={SUSPECTS}
            stress={stress}
            collectedIds={collectedIds}
            connectedPairs={connectedPairs}
            unlockedQuestions={unlockedQuestions}
            currentNodeId={currentNodeId}
            confessed={confessed}
            activeSuspectId={activeSuspectId}
            currentLanguage={currentLanguage}
            t={t}
            playClick={playClick}
            isOptionAvailable={isOptionAvailable}
            onChooseOption={chooseOption}
            onSelectSuspect={setActiveSuspectId}
            onDeselectSuspect={() => setActiveSuspectId(null)}
            translateSuspectRole={translateSuspectRole}
            translateSuspectBio={translateSuspectBio}
            translateDialogueText={translateDialogueText}
            translateDialogueOptionLabel={translateDialogueOptionLabel}
          />
        )}

        {/* ── Evidence Notebook tab ── */}
        {tab === "notebook" && (
          <EvidenceNotebook
            evidence={EVIDENCE}
            collectedIds={collectedIds}
            currentLanguage={currentLanguage}
            t={t}
            playClick={playClick}
            onExamineLockedEvidence={examineLockedEvidence}
            onSelectEvidence={setSelectedEvidenceForInspector}
            translateEvidenceTitle={translateEvidenceTitle}
            translateEvidenceShortDesc={translateEvidenceShortDesc}
            translateEvidenceFullDesc={translateEvidenceFullDesc}
            translateEvidenceLocation={translateEvidenceLocation}
          />
        )}

        {/* ── Conclusions tab ── */}
        {tab === "conclusions" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex-1 overflow-y-auto noir-scroll-contain p-5" role="tabpanel" dir={isAr ? "rtl" : "ltr"}
          >
            <p className="font-mono mb-4 px-1" style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 10, letterSpacing: "0.08em", textAlign: isAr ? "right" : "left" }}>
              {conclusions.length} {isAr ? "استنتاج" : "conclusions"}
            </p>
            {conclusions.length === 0 ? (
              <div className="rounded-xl p-6 text-center" style={{ background: "var(--noir-bg-alt, #16100C)", border: "1px solid var(--noir-border, rgba(245,166,35,0.15))" }}>
                <p style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 13 }}>
                  {isAr ? "🧩 اربط الأدلة على اللوحة لجمع الاستنتاجات هنا" : "🧩 Connect evidence on the board to collect conclusions here"}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {conclusions.map((c, idx) => (
                  <motion.div key={c.id} initial={{ opacity: 0, x: isAr ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.15 }}
                    className="rounded-xl p-4" style={{ background: "var(--noir-bg-alt, #16100C)", border: "1px solid var(--noir-border, rgba(245,166,35,0.2))", textAlign: isAr ? "right" : "left" }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono font-bold shrink-0 mt-0.5" style={{ color: "var(--noir-accent, #D4944A)", fontSize: 11 }}>#{idx + 1}</span>
                      <p className="leading-relaxed" style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontSize: 13, lineHeight: 1.7 }}>{c.message}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            {SUSPECTS && SUSPECTS.length > 0 && (
              <div className="mt-6">
                <p className="font-mono mb-3 px-1" style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 10, letterSpacing: "0.08em", textAlign: isAr ? "right" : "left" }}>
                  {isAr ? "المشتبه بهم" : "SUSPECTS"}
                </p>
                <div className="space-y-2">
                  {SUSPECTS.map((s) => (
                    <div key={s.id} className="rounded-xl p-3 flex items-center gap-3" style={{ background: "var(--noir-bg-alt, #16100C)", border: "1px solid var(--noir-border, rgba(245,166,35,0.15))", textAlign: isAr ? "right" : "left" }}>
                      <span style={{ fontSize: 16 }}>👤</span>
                      <div className="flex-1">
                        <p className="font-semibold" style={{ color: "var(--noir-text, #F3F4F6)", fontSize: 13 }}>
                          {isAr ? s.name : s.name_en}
                        </p>
                        <p style={{ color: "var(--noir-text-muted, #6B7280)", fontSize: 11 }}>
                          {translateSuspectRole(s.id, s.role)}
                        </p>
                      </div>
                      <span style={{ color: confessed.has(s.id) ? "#22c55e" : "var(--noir-text-muted, #6B7280)", fontSize: 10, fontWeight: 700 }}>
                        {confessed.has(s.id) ? (isAr ? "اعترف" : "CONFESSED") : (isAr ? "قيد التحقيق" : "UNDER INVESTIGATION")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ── Accusation tab ── */}
        {tab === "accusation" && (
          <AccusationModal
            caseId={caseId}
            accusationOptions={CASE?.accusation_options}
            obfuscatedSolution={obfuscatedSolution}
            penalty={CASE?.meta?.penalty_wrong_accusation_pts ?? 150}
            accusationsRemaining={accusationsRemaining}
            collectedEvidence={decisiveEvidenceOptions}
            currentLanguage={currentLanguage}
            t={t}
            playClick={playClick}
            triggerHaptic={triggerHaptic}
            onWin={handleWin}
            onWrongAccusation={handleWrongAccusation}
            translateMotive={translateMotive}
            translateMethod={translateMethod}
            translateLocation={translateLocation}
            translateEvidenceTitle={translateEvidenceTitle}
            pushToast={pushToast}
          />
        )}

        {/* ── Toast strip ── */}
        <div className="absolute left-3 right-3 flex flex-col gap-2 pointer-events-none" style={{ bottom: 16, zIndex: 60 }} aria-live="polite">
          <AnimatePresence>
            {toasts.map((toast) => {
              const toneColor = toast.tone === "success" ? "#22c55e" : toast.tone === "danger" ? "#ef4444" : "#D4944A";
              const toneIcon = toast.tone === "success" ? "✓" : toast.tone === "danger" ? "!" : "i";
              return (
                <motion.div
                  key={toast.id}
                  initial={{ opacity: 0, x: isAr ? -20 : 20, y: 8 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, x: isAr ? -20 : 20, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl px-4 py-3 flex items-center gap-3"
                  dir={isAr ? "rtl" : "ltr"}
                  style={{
                    background: "linear-gradient(145deg, #151515, #0D0D0D)",
                    borderLeft: `3px solid ${toneColor}`,
                    boxShadow: `0 4px 16px rgba(0,0,0,0.7), 0 0 20px ${toneColor}10`,
                    color: "#E5E7EB",
                    fontSize: 12.5,
                    lineHeight: 1.6,
                    pointerEvents: "auto",
                    backdropFilter: "blur(8px)",
                  }}
                  role="alert"
                >
                  <span
                    className="flex-shrink-0 flex items-center justify-center rounded-full font-mono font-bold"
                    style={{
                      width: 20, height: 20,
                      background: `${toneColor}20`,
                      border: `1px solid ${toneColor}40`,
                      color: toneColor,
                      fontSize: 10,
                    }}
                  >
                    {toneIcon}
                  </span>
                  <span className="flex-1">{toast.message}</span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* ── Confetti canvas ── */}
        {confettiPieces && (
          <div className="fixed inset-0 pointer-events-none z-[101]" aria-hidden="true">
            {/* Golden sparkle burst */}
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 3, opacity: 0 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              style={{
                position: "absolute", top: "50%", left: "50%",
                width: 200, height: 200,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(212,148,74,0.3) 0%, transparent 70%)",
                transform: "translate(-50%, -50%)",
              }}
            />
            {confettiPieces.map((p, i) => (
              <motion.div
                key={i}
                initial={{ x: `${p.x}vw`, y: `${p.y}vh`, rotate: p.rotation, opacity: 1, scale: 1 }}
                animate={{
                  y: "120vh",
                  rotate: p.rotation + (i % 2 === 0 ? 360 : -360),
                  opacity: [1, 0.8, 0],
                  scale: [1, 1.2, 0.5],
                }}
                transition={{
                  duration: 3 + p.speed * 2,
                  ease: "easeIn",
                  delay: Math.random() * 0.8,
                }}
                style={{
                  position: "absolute",
                  width: i % 3 === 0 ? 4 : 8,
                  height: i % 3 === 0 ? 4 : 8,
                  background: p.color,
                  borderRadius: i % 4 === 0 ? "50%" : i % 4 === 1 ? 2 : "0%",
                  left: 0,
                  top: 0,
                  boxShadow: i % 5 === 0 ? `0 0 6px ${p.color}` : "none",
                  clipPath: i % 4 === 2 ? "polygon(50% 0%, 100% 100%, 0% 100%)" : undefined,
                }}
              />
            ))}
          </div>
        )}

        {/* ── Win / Lose overlay ── */}
        {gameResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 overflow-y-auto noir-scroll-contain"
            style={{ background: "linear-gradient(180deg, rgba(5,5,5,0.98), rgba(10,10,10,0.99))" }}
            role="dialog" aria-modal="true" dir={isAr ? "rtl" : "ltr"}
          >
            {/* Decorative top glow */}
            <div className="absolute top-0 left-0 right-0 pointer-events-none" aria-hidden="true">
              <div style={{
                height: 200,
                background: gameResult === "win"
                  ? "radial-gradient(ellipse at 50% 0%, rgba(34,197,94,0.08) 0%, transparent 70%)"
                  : "radial-gradient(ellipse at 50% 0%, rgba(239,68,68,0.06) 0%, transparent 70%)",
                filter: "blur(40px)",
              }} />
            </div>

            {gameResult === "win" ? (
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="text-center max-w-md w-full relative"
                style={{ textAlign: isAr ? "right" : "left" }}
              >
                {/* Trophy with glow */}
                <motion.div
                  animate={{ scale: [1, 1.05, 1], rotate: [0, -3, 3, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="text-center mb-2"
                  style={{ fontSize: 64, filter: "drop-shadow(0 0 30px rgba(34,197,94,0.3))" }}
                >
                  🏆
                </motion.div>

                {/* Stars */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="my-3 text-center"
                  style={{ fontSize: 30, color: "#fbbf24", letterSpacing: "0.15em" }}
                >
                  {"★".repeat(Math.max(0, Math.min(3, rating?.stars ?? 1)))}
                  <span style={{ color: "rgba(255,255,255,0.1)" }}>
                    {"☆".repeat(Math.max(0, 3 - (rating?.stars ?? 1)))}
                  </span>
                </motion.div>

                {/* Title */}
                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="font-bold text-balance mb-1"
                  style={{ color: "#22c55e", fontSize: 26 }}
                >
                  {t("win_title")}
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="font-bold mb-4"
                  style={{ color: "var(--noir-accent, #D4944A)", fontSize: 13 }}
                >
                  {getDetectiveTitle(rating?.stars ?? 1, currentLanguage)}
                </motion.p>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45 }}
                  className="leading-relaxed mb-4 text-center"
                  style={{ color: "var(--noir-text-muted, #9CA3AF)", fontSize: 13.5 }}
                >
                  {translateRatingMessage(rating?.id ?? "", rating?.message ?? "")}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 }}
                  className="font-mono mb-5 text-center rounded-xl p-3"
                  style={{ background: "rgba(212,148,74,0.06)", border: "1px solid rgba(212,148,74,0.2)" }}
                >
                  <span style={{ color: "var(--noir-accent, #D4944A)", fontSize: 22, fontWeight: 700 }}>
                    {score}
                  </span>
                  <span style={{ color: "#6B7280", fontSize: 12 }}> {isAr ? "نقطة" : "pts"}</span>
                  <span style={{ color: "#4B5563", margin: "0 10px" }}>•</span>
                  <span style={{ color: "#9CA3AF", fontSize: 13 }}>⏱ {formatTime(elapsedSeconds)}</span>
                </motion.div>

                {/* Classified report */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                  className="rounded-xl p-4 mb-6 text-left"
                  style={{
                    background: "linear-gradient(145deg, rgba(34,197,94,0.04), rgba(0,0,0,0.3))",
                    border: "1px solid rgba(34,197,94,0.2)",
                    textAlign: isAr ? "right" : "left",
                  }}
                >
                  <p className="font-semibold mb-2 font-mono" style={{ color: "#22c55e", fontSize: 10, letterSpacing: "0.12em", textAlign: isAr ? "right" : "left" }}>
                    ▸ {isAr ? "تقرير سري" : "CLASSIFIED FILE"}
                  </p>
                  <p className="leading-relaxed" style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontSize: 13, lineHeight: 1.8, minHeight: 50, textAlign: isAr ? "right" : "left" }}>
                    {typedExplanation}
                    <motion.span
                      animate={{ opacity: [1, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity }}
                      className="inline-block"
                      style={{ color: "#22c55e", [isAr ? "marginRight" : "marginLeft"]: 2 }}
                      aria-hidden="true"
                    >▌</motion.span>
                  </p>
                </motion.div>

                {/* Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: "0 6px 30px rgba(212,148,74,0.25)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { playClick(); restartGame(); }}
                    className="w-full font-semibold mb-3 rounded-xl"
                    style={{
                      background: "linear-gradient(135deg, var(--noir-btn-bg, #D4944A), var(--noir-btn-hover, #C4843A))",
                      border: "none",
                      color: "var(--noir-btn-text, #0A0A08)",
                      padding: "14px 0",
                      fontSize: 14,
                      cursor: "pointer",
                      boxShadow: "0 4px 20px rgba(212,148,74,0.2)",
                    }}
                  >{t("restart_game")}</motion.button>
                  <div className="flex gap-2">
                    <motion.button
                      whileHover={{ scale: 1.02, background: "rgba(255,255,255,0.05)" }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { playClick(); onExitToSelect(); }}
                      className="flex-1 font-semibold rounded-xl"
                      style={{ background: "var(--noir-ghost, rgba(255,255,255,0.02))", border: "1px solid var(--noir-border, rgba(255,255,255,0.08))", color: "var(--noir-text-muted, #9CA3AF)", padding: "12px 0", fontSize: 13, cursor: "pointer" }}
                    >{isAr ? "← قضايا أخرى" : "← More Cases"}</motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => { playClick(); const text = isAr ? `🕵️ حللت "${CASE?.meta?.title}" في ${formatTime(elapsedSeconds)} بـ ${score} نقطة! ${"★".repeat(Math.max(0, Math.min(3, rating?.stars ?? 1)))}` : `🕵️ I solved "${CASE?.meta?.title_en}" in ${formatTime(elapsedSeconds)} with ${score} points! ${"★".repeat(Math.max(0, Math.min(3, rating?.stars ?? 1)))}`; if (navigator.share) navigator.share({ title: isAr ? "كشف الحقيقة" : "Unveiled Truth", text }).catch(() => {}); else navigator.clipboard?.writeText(text).then(() => pushToast(isAr ? "✅ نُسخت النتيجة" : "✅ Score copied", "success")).catch(() => {}); }}
                      className="flex-shrink-0 font-semibold rounded-xl"
                      style={{ background: "rgba(212,148,74,0.08)", border: "1px solid rgba(212,148,74,0.2)", color: "var(--noir-accent, #D4944A)", padding: "12px 18px", fontSize: 14, cursor: "pointer" }}
                      aria-label={isAr ? "مشاركة" : "Share"}
                    >📤</motion.button>
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="text-center max-w-md w-full relative"
                style={{ textAlign: isAr ? "right" : "left" }}
              >
                <motion.div
                  animate={{ scale: [1, 1.08, 1], rotate: [0, -2, 2, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                  className="text-center mb-2"
                  style={{ fontSize: 64 }}
                >
                  🚨
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="my-3 text-center"
                  style={{ fontSize: 26, color: "rgba(255,255,255,0.1)", letterSpacing: "0.2em" }}
                >☆☆☆</motion.div>

                <motion.h2
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="font-bold text-balance mb-3"
                  style={{ color: "#ef4444", fontSize: 28 }}
                >
                  {t("lose_title")}
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="leading-relaxed mb-5 text-center"
                  style={{ color: "var(--noir-text-muted, #9CA3AF)", fontSize: 14, lineHeight: 1.8 }}
                >
                  {t("lose_desc")}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.45 }}
                  className="font-mono mb-5 text-center rounded-xl p-3"
                  style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}
                >
                  <span style={{ color: "#9CA3AF", fontSize: 13 }}>{isAr ? "النقاط النهائية" : "Final Score"}: </span>
                  <span style={{ color: "#fca5a5", fontSize: 18, fontWeight: 700 }}>{score}</span>
                  <span style={{ color: "#4B5563", margin: "0 8px" }}>•</span>
                  <span style={{ color: "#9CA3AF", fontSize: 12 }}>⏱ {formatTime(elapsedSeconds)}</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="rounded-xl p-4 mb-6 text-left"
                  style={{
                    background: "linear-gradient(145deg, rgba(239,68,68,0.04), rgba(0,0,0,0.3))",
                    border: "1px solid rgba(239,68,68,0.2)",
                    textAlign: isAr ? "right" : "left",
                  }}
                >
                  <p className="font-semibold mb-2 font-mono" style={{ color: "#ef4444", fontSize: 10, letterSpacing: "0.12em", textAlign: isAr ? "right" : "left" }}>
                    ▸ {isAr ? "الحقيقة الكاملة" : "CLASSIFIED TRUTH"}
                  </p>
                  <p className="leading-relaxed" style={{ color: "var(--noir-text-secondary, #D1D5DB)", fontSize: 13, lineHeight: 1.8, textAlign: isAr ? "right" : "left" }}>
                    {winExplanation}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                >
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: "0 6px 30px rgba(212,148,74,0.25)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { playClick(); restartGame(); }}
                    className="w-full font-semibold mb-3 rounded-xl"
                    style={{
                      background: "linear-gradient(135deg, var(--noir-btn-bg, #D4944A), var(--noir-btn-hover, #C4843A))",
                      border: "none",
                      color: "var(--noir-btn-text, #0A0A08)",
                      padding: "14px 0",
                      fontSize: 14,
                      cursor: "pointer",
                      boxShadow: "0 4px 20px rgba(212,148,74,0.2)",
                    }}
                  >{t("try_again")}</motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02, background: "rgba(255,255,255,0.05)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { playClick(); onExitToSelect(); }}
                    className="w-full font-semibold rounded-xl"
                    style={{ background: "var(--noir-ghost, rgba(255,255,255,0.02))", border: "1px solid var(--noir-border, rgba(255,255,255,0.08))", color: "var(--noir-text-muted, #9CA3AF)", padding: "12px 0", fontSize: 13, cursor: "pointer" }}
                  >{isAr ? "← اختر قضية أخرى" : "← Choose Another Case"}</motion.button>
                </motion.div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── Cinematic Inspector ── */}
        <AnimatePresence>
          {selectedEvidenceForInspector && (
            <CinematicInspectorOverlay
              item={selectedEvidenceForInspector}
              onClose={() => setSelectedEvidenceForInspector(null)}
              currentLanguage={currentLanguage}
              translateEvidenceTitle={translateEvidenceTitle}
              translateEvidenceFullDesc={translateEvidenceFullDesc}
              translateEvidenceLocation={translateEvidenceLocation}
            />
          )}
        </AnimatePresence>

        {/* ── Tutorial Overlay ── */}
        <AnimatePresence>
          {showTutorial && (
            <GameTutorial
              language={currentLanguage}
              caseMeta={CASE ? {
                id: CASE.id,
                title: CASE.meta.title,
                title_en: CASE.meta.title_en,
                estimated_time_minutes: CASE.meta.estimated_time_minutes,
                max_score: CASE.meta.max_score,
                accusations_remaining: CASE.player_state_defaults.accusations_remaining,
              } : undefined}
              onComplete={() => {
                setShowTutorial(false);
                try { localStorage.setItem("noir_tutorial_seen", "true"); } catch { /**/ }
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
