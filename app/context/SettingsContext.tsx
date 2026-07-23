"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from "react";
import { audioEngine } from "@/lib/audio-engine";

type PreferenceStorage = {
  get: (options: { key: string }) => Promise<{ value: string | null }>;
  set: (options: { key: string; value: string }) => Promise<void>;
};

// Helper to determine if running inside browser
const isClient = typeof window !== "undefined";

// Helper to get Preferences (mocked for web)
const getPreferences = async (): Promise<{ Prefs: PreferenceStorage | null }> => {
  if (!isClient) {
    return { Prefs: null };
  }

  try {
    const win = window as unknown as Record<string, unknown>;
    const cap = win["Capacitor"] as Record<string, unknown> | undefined;
    const plugins = cap?.["Plugins"] as Record<string, unknown> | undefined;
    const PreferencesPlugin = plugins?.["Preferences"] as unknown;

    if (
      PreferencesPlugin &&
      typeof (PreferencesPlugin as PreferenceStorage).get === "function" &&
      typeof (PreferencesPlugin as PreferenceStorage).set === "function"
    ) {
      return { Prefs: PreferencesPlugin as PreferenceStorage };
    }
  } catch (_error) {
    // Fall back to localStorage when Capacitor Preferences plugin is unavailable.
  }

  return { Prefs: null };
};

// ─── Translations Dictionary ──────────────────────────────────────────────────

const TRANSLATIONS = {
  ar: {
    // Tabs
    tab_case: "القضية",
    tab_board: "اللوحة",
    tab_suspects: "المشتبه بهم",
    tab_notebook: "دفتر الأدلة",
    tab_conclusions: "الاستنتاجات",
    tab_accusation: "الاتهام",

    // General UI
    settings_title: "إعدادات اللعبة",
    audio_toggle: "المؤثرات والموسيقى",
    vibration_toggle: "الاهتزاز اللمسي",
    language_select: "لغة اللعبة",
    theme_select: "مظهر الواجهة",
    theme_dark: "داكن (كلاسيك)",
    theme_light: "مضيء",
    reset_timer: "إعادة ضبط المؤقت",
    reset_timer_confirm: "تم إعادة ضبط المؤقت",
    scratchpad_title: "✏️ مفكرة المحقق",
    scratchpad_placeholder: "اكتب ملاحظاتك هنا… الأفكار، الروابط، الشكوك...",
    scratchpad_autosave: "يُحفظ تلقائياً",
    start_investigation: "🕵️ ابدأ التحقيق — إلى لوحة الأدلة",
    case_file_no: "ملف القضية رقم",
    crime_summary: "ملخص الجريمة",
    crime_background: "خلفية الأحداث",
    difficulty: "الصعوبة",
    estimated_time: "الوقت المتوقع",
    minutes: "دقيقة",
    score_label: "النقاط",
    attempts_left: "المحاولات المتبقية",
    acc_title: "⚖️ توجيه الاتهام الرسمي",
    acc_desc: "اختر المتهم والدافع والوسيلة والمكان والدليل القاطع. الاتهام الخاطئ يكلفك نقاطاً.",
    acc_suspect: "👤 المتهم",
    acc_motive: "🎯 الدافع",
    acc_method: "🧪 وسيلة الجريمة",
    acc_location: "📍 مكان الجريمة",
    acc_evidence: "🔑 الدليل القاطع",
    acc_submit: "⚖️ تأكيد الاتهام — SUBMIT ACCUSATION",
    acc_choose_suspect: "— اختر المتهم —",
    acc_choose_motive: "— اختر الدافع —",
    acc_choose_method: "— اختر الوسيلة —",
    acc_choose_location: "— اختر المكان —",
    acc_choose_evidence: "— اختر الدليل القاطع —",
    all_evidence_placed: "— تم تثبيت جميع الأدلة —",
    available_evidence: "الأدلة المجمعة",
    evidence_found_title: "دليلاً مكتشفاً",
    evidence_unknown: "دليل مجهول",
    evidence_unknown_desc: "🔍 استمر في التحقيق لكشف هذا الدليل",
    evidence_press_details: "▼ اضغط للتفاصيل",
    evidence_press_collapse: "▲ اضغط للطي",
    filter_all: "الكل",
    filter_document: "وثائق 📄",
    filter_digital_device: "رقمية 💻",
    filter_physical_object: "مادية 🧪",
    filter_video: "فيديو 🎥",
    dialogue_questions: "الأسئلة والتحقيق",
    dialogue_back: "◀ عودة للمشتبه بهم",
    dialogue_stress: "التوتر",
    dialogue_press_to_ask: "اضغط لطرح السؤال",
    restart_game: "🔄 إعادة اللعب",
    try_again: "🔄 حاول مجدداً",
    win_title: "لقد حللت القضية!",
    lose_title: "اتهام خاطئ — أُغلقت القضية",
    lose_desc: "كانت لديك فرصة واحدة لتوجيه الاتهام، لكن أحد عناصر الاتهام لم يطابق الحقيقة.",
    time_spent: "الوقت المنقضي",
    tutorial_show: "📖 عرض الدليل التعليمي",
  },
  en: {
    // Tabs
    tab_case: "Case File",
    tab_board: "Evidence Board",
    tab_suspects: "Suspects",
    tab_notebook: "Evidence Log",
    tab_conclusions: "Conclusions",
    tab_accusation: "Accusation",

    // General UI
    settings_title: "Game Settings",
    audio_toggle: "Sound & Music",
    vibration_toggle: "Haptic Feedback",
    language_select: "Language",
    theme_select: "Interface Theme",
    theme_dark: "Dark Noir",
    theme_light: "Light",
    reset_timer: "Reset Timer",
    reset_timer_confirm: "Timer Reset",
    scratchpad_title: "✏️ Detective Pad",
    scratchpad_placeholder: "Write your notes, theories, links or clues here...",
    scratchpad_autosave: "Auto-saved",
    start_investigation: "🕵️ Start Investigation — To Board",
    case_file_no: "Case File No.",
    crime_summary: "Crime Summary",
    crime_background: "Background Details",
    difficulty: "Difficulty",
    estimated_time: "Estimated Time",
    minutes: "min",
    score_label: "Score",
    attempts_left: "Attempts Left",
    acc_title: "⚖️ Formal Accusation",
    acc_desc: "Choose the suspect, motive, method, location, and key evidence. An incorrect accusation will cost you points.",
    acc_suspect: "👤 Suspect",
    acc_motive: "🎯 Motive",
    acc_method: "🧪 Murder Weapon/Method",
    acc_location: "📍 Crime Scene Location",
    acc_evidence: "🔑 Decisive Clue",
    acc_submit: "⚖️ Confirm Accusation",
    acc_choose_suspect: "— Select Suspect —",
    acc_choose_motive: "— Select Motive —",
    acc_choose_method: "— Select Method —",
    acc_choose_location: "— Select Location —",
    acc_choose_evidence: "— Select Decisive Clue —",
    all_evidence_placed: "— ALL EVIDENCE PLACED —",
    available_evidence: "Evidence Bag",
    evidence_found_title: "discovered clues",
    evidence_unknown: "Unknown Evidence",
    evidence_unknown_desc: "🔍 Keep investigating to unlock this clue",
    evidence_press_details: "▼ Tap for details",
    evidence_press_collapse: "▲ Tap to collapse",
    filter_all: "All",
    filter_document: "Docs 📄",
    filter_digital_device: "Digital 💻",
    filter_physical_object: "Physical 🧪",
    filter_video: "Video 🎥",
    dialogue_questions: "Interrogation & Questions",
    dialogue_back: "◀ Back to Suspects",
    dialogue_stress: "Stress Level",
    dialogue_press_to_ask: "Tap to ask question",
    restart_game: "🔄 Replay Game",
    try_again: "🔄 Try Again",
    win_title: "Case Solved!",
    lose_title: "Wrong Accusation — Case Closed",
    lose_desc: "You had one final attempt, but one of your claims did not match the truth.",
    time_spent: "Time Elapsed",
    tutorial_show: "📖 Show Tutorial",
  },
};

// ─── Exported translation types ─────────────────────────────────────────────
export type TranslationKey = keyof (typeof TRANSLATIONS)["ar"];
export type TranslationFn  = (key: TranslationKey) => string;

interface SettingsContextType {
  isAudioOn: boolean;
  currentLanguage: "ar" | "en";
  vibration: boolean;
  theme: "dark" | "light";
  toggleAudio: () => void;
  changeLanguage: (lang: "ar" | "en") => void;
  toggleVibration: () => void;
  toggleTheme: () => void;
  playClick: () => void;
  triggerHaptic: () => void;
  playTypewriterTick: () => void;
  stopAllAmbient: () => void;
  resetTypewriterTick: () => void;
  t: TranslationFn;
}


const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// isClient is declared above getPreferences to avoid TDZ

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [currentLanguage, setCurrentLanguage] = useState<"ar" | "en">("ar");
  const [vibration, setVibration] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioInitialized = useRef(false);
  const bgAudioCanPlayHandlerRef = useRef<(() => void) | null>(null);
  const bgAudioAbortHandlerRef = useRef<(() => void) | null>(null);

  // 1. Initial hydration of settings from Capacitor Preferences with fallbacks
  useEffect(() => {
    if (!isClient) return;

    const loadSettings = async () => {
      try {
        const { Prefs } = await getPreferences();
        if (Prefs) {
          const audioRes = await Prefs.get({ key: "isAudioOn" });
          if (audioRes.value !== null) {
            setIsAudioOn(audioRes.value === "true");
          } else {
            // fallback to localStorage
            const localAudio = localStorage.getItem("isAudioOn");
            if (localAudio !== null) setIsAudioOn(localAudio === "true");
          }

          const langRes = await Prefs.get({ key: "currentLanguage" });
          if (langRes.value === "ar" || langRes.value === "en") {
            setCurrentLanguage(langRes.value);
          } else {
            const localLang = localStorage.getItem("currentLanguage") as "ar" | "en";
            if (localLang === "ar" || localLang === "en") setCurrentLanguage(localLang);
          }

          const vibRes = await Prefs.get({ key: "vibration" });
          if (vibRes.value !== null) {
            setVibration(vibRes.value === "true");
          } else {
            const localVib = localStorage.getItem("vibration");
            if (localVib !== null) setVibration(localVib === "true");
          }

          const themeRes = await Prefs.get({ key: "theme" });
          if (themeRes.value === "dark" || themeRes.value === "light") {
            setTheme(themeRes.value);
          } else {
            const localTheme = localStorage.getItem("theme") as "dark" | "light";
            if (localTheme === "dark" || localTheme === "light") setTheme(localTheme);
          }
        } else {
          // fallback to localStorage
          const localAudio = localStorage.getItem("isAudioOn");
          if (localAudio !== null) setIsAudioOn(localAudio === "true");
          const localLang = localStorage.getItem("currentLanguage") as "ar" | "en";
          if (localLang === "ar" || localLang === "en") setCurrentLanguage(localLang);
          const localVib = localStorage.getItem("vibration");
          if (localVib !== null) setVibration(localVib === "true");
          const localTheme = localStorage.getItem("theme") as "dark" | "light";
          if (localTheme === "dark" || localTheme === "light") setTheme(localTheme);
        }
      } catch (e) {
        console.warn("Could not load preferences from Capacitor, using localStorage fallback:", e);
      }
    };

    loadSettings();
  }, []);

  const isAudioOnRef = useRef(isAudioOn);
  useEffect(() => {
    isAudioOnRef.current = isAudioOn;
  }, [isAudioOn]);

  // 2. Initialize Audio & set up interaction trigger for browser compliance
  useEffect(() => {
    if (!isClient) return;

    // Initialize Audio & set up interaction trigger for browser compliance
    const unlockAudio = () => {
      // P1: Notify gesture gate first — sets _gestureReceived=true so ctx.resume()
      // works correctly on Android WebView when AudioContext starts in 'suspended' state.
      audioEngine.notifyGesture();
      audioEngine.init().then(() => {
        if (isAudioOnRef.current) {
          audioEngine.setAmbientVolume(0.4);
          audioEngine.playAmbient();
        }
      }).catch(() => {});

      // Fallback: HTML5 Audio ONLY if Web Audio API is not available
      if (!audioEngine.isReady() && !bgAudioRef.current) {
        const audio = new Audio("bg-music-noir.mp3");
        audio.loop = true;
        audio.volume = 0.4;
        audio.preload = "auto";
        bgAudioRef.current = audio;

        const handleCanPlayThrough = () => {
          if (isAudioOnRef.current && audio.paused && !audioEngine.isReady()) {
            audio.play()
              .then(() => { audioInitialized.current = true; })
              .catch(() => {});
          }
        };

        const handleAbort = () => {
          audio.removeEventListener("canplaythrough", handleCanPlayThrough);
        };

        bgAudioCanPlayHandlerRef.current = handleCanPlayThrough;
        bgAudioAbortHandlerRef.current = handleAbort;

        audio.addEventListener("canplaythrough", handleCanPlayThrough);
        audio.addEventListener("abort", handleAbort);
      }

      if (!audioEngine.isReady() && isAudioOnRef.current && bgAudioRef.current?.paused) {
        bgAudioRef.current.play()
          .then(() => {
            audioInitialized.current = true;
          })
          .catch(() => {
            // retry once after 200ms; no ref needed since retry timer is harmless if unmounted
            setTimeout(() => {
              if (bgAudioRef.current && bgAudioRef.current.paused && isAudioOnRef.current) {
                bgAudioRef.current.play()
                  .then(() => { audioInitialized.current = true; })
                  .catch(() => {});
              }
            }, 200);
          });
      }

      const targets: EventTarget[] = [window, document];
      targets.forEach((t) => {
        t.removeEventListener("pointerdown", unlockAudio);
        t.removeEventListener("click", unlockAudio);
        t.removeEventListener("touchstart", unlockAudio);
      });
    };

    const targets: EventTarget[] = [window, document];
    targets.forEach((t) => {
      t.addEventListener("pointerdown", unlockAudio);
      t.addEventListener("click", unlockAudio);
      t.addEventListener("touchstart", unlockAudio, { passive: true });
    });

    return () => {
      targets.forEach((t) => {
        t.removeEventListener("pointerdown", unlockAudio);
        t.removeEventListener("click", unlockAudio);
        t.removeEventListener("touchstart", unlockAudio);
      });
      audioEngine.destroy();
      if (bgAudioRef.current) {
        if (bgAudioCanPlayHandlerRef.current) {
          bgAudioRef.current.removeEventListener("canplaythrough", bgAudioCanPlayHandlerRef.current);
          bgAudioCanPlayHandlerRef.current = null;
        }
        if (bgAudioAbortHandlerRef.current) {
          bgAudioRef.current.removeEventListener("abort", bgAudioAbortHandlerRef.current);
          bgAudioAbortHandlerRef.current = null;
        }
        bgAudioRef.current.pause();
        bgAudioRef.current.src = "";
        bgAudioRef.current = null;
      }
    };
  }, []);

  // 3. Keep audio playing state synced with isAudioOn value (mute/unmute, no restart)
  useEffect(() => {
    if (!isClient) return;

    if (audioEngine.isReady()) {
      if (isAudioOn) {
        audioEngine.resumeContext();
        audioEngine.setAmbientVolume(0.4);
        if (!audioEngine.isPlayingAmbient()) {
          audioEngine.playAmbient();
        }
      } else {
        audioEngine.setAmbientVolume(0);
        audioEngine.suspendContext();
      }
      // Never play HTML5 Audio when Web Audio API is ready
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
      }
      return;
    }

    // Fallback: HTML5 Audio (only if Web Audio API is NOT ready)
    if (bgAudioRef.current) {
      if (isAudioOn) {
        try {
          bgAudioRef.current.play()
            .then(() => {
              audioInitialized.current = true;
            })
            .catch(() => {});
        } catch (_) {}
      } else {
        bgAudioRef.current.pause();
      }
    }
  }, [isAudioOn]);

  // 3b. Resume audio after visibility change (Android Capacitor background/foreground)
  useEffect(() => {
    if (!isClient) return;

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isAudioOnRef.current) {
        audioEngine.resumeContext();
        audioEngine.resume().catch(() => {});
        if (bgAudioRef.current && !audioEngine.isReady()) {
          bgAudioRef.current.play()
            .then(() => { audioInitialized.current = true; })
            .catch(() => {});
        }
      }
      if (document.visibilityState === "hidden") {
        audioEngine.setAmbientVolume(0);
        audioEngine.suspendContext();
        if (bgAudioRef.current) {
          bgAudioRef.current.pause();
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    const w = window as unknown as Record<string, unknown>;
    const cap = w["Capacitor"] as Record<string, unknown> | undefined;
    const plugins = cap?.["Plugins"] as Record<string, unknown> | undefined;
    const appPlugin = plugins?.["App"] as Record<string, unknown> | undefined;

    let pauseListener: { remove?: () => void } | undefined;
    let resumeListener: { remove?: () => void } | undefined;

    if (typeof appPlugin?.["addListener"] === "function") {
      const addListener = appPlugin["addListener"] as (
        eventName: string,
        callback: () => void,
      ) => Promise<{ remove?: () => void }>;

      void addListener("pause", () => {
        audioEngine.setAmbientVolume(0);
        audioEngine.suspendContext();
        if (bgAudioRef.current) {
          bgAudioRef.current.pause();
        }
      }).then((handle) => { pauseListener = handle; }).catch(() => {});

      void addListener("resume", () => {
        if (!isAudioOnRef.current) return;
        if (audioEngine.isReady()) {
          audioEngine.resumeContext();
          audioEngine.resume().catch(() => {});
        } else if (bgAudioRef.current) {
          bgAudioRef.current.play().catch(() => {});
        }
      }).then((handle) => { resumeListener = handle; }).catch(() => {});
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      if (pauseListener?.remove) pauseListener.remove();
      if (resumeListener?.remove) resumeListener.remove();
    };
  }, []);

  // 4. Set document dir and lang attributes based on selected language
  useEffect(() => {
    if (!isClient) return;

    const html = document.documentElement;
    html.setAttribute("lang", currentLanguage);
    html.setAttribute("dir", currentLanguage === "ar" ? "rtl" : "ltr");
  }, [currentLanguage]);

  // 5. Apply theme classes dynamically to document root
  useEffect(() => {
    if (!isClient) return;

    const html = document.documentElement;
    if (theme === "light") {
      html.classList.remove("dark");
      html.classList.add("light");
    } else {
      html.classList.remove("light");
      html.classList.add("dark");
    }
  }, [theme]);

  // ─── Control Handlers ───────────────────────────────────────────────────────

  const playClick = useCallback(() => {
    if (!isAudioOn || !isClient) return;
    try {
      audioEngine.playClick();
    } catch (_) {}
  }, [isAudioOn]);

  const triggerHaptic = useCallback(async () => {
    if (!vibration) return;
    try {
      const { Capacitor } = await import("@capacitor/core");
      if (Capacitor.isNativePlatform()) {
        const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
        await Haptics.impact({ style: ImpactStyle.Medium });
        return;
      }
      // Fallback: navigator.vibrate (web Chrome Android)
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(25);
      }
    } catch {
      // Vibration unsupported — silently ignore
    }
  }, [vibration]);

  const toggleAudio = useCallback(async () => {
    const newValue = !isAudioOn;
    isAudioOnRef.current = newValue;
    setIsAudioOn(newValue);

    if (newValue) {
      // Turning ON — fade audio back in (no restart)
      try {
        if (audioEngine.isReady()) {
          audioEngine.setAmbientVolume(0.4);
        } else {
          await audioEngine.init();
          if (audioEngine.isReady()) {
            audioEngine.setAmbientVolume(0.4);
            audioEngine.playAmbient();
          } else if (bgAudioRef.current && bgAudioRef.current.paused) {
            bgAudioRef.current.play()
              .then(() => { audioInitialized.current = true; })
              .catch(() => {});
          }
        }
      } catch (_) {}
    } else {
      // Turning OFF — just mute, don't stop (preserves position)
      try {
        audioEngine.setAmbientVolume(0);
      } catch (_) {}
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
      }
    }

    try {
      const { Prefs } = await getPreferences();
      if (Prefs) await Prefs.set({ key: "isAudioOn", value: String(newValue) });
    } catch (_) {}
    try {
      localStorage.setItem("isAudioOn", String(newValue));
    } catch (_) {}
  }, [isAudioOn]);

  const changeLanguage = useCallback(async (lang: "ar" | "en") => {
    setCurrentLanguage(lang);
    playClick();
    try {
      const { Prefs } = await getPreferences();
      if (Prefs) await Prefs.set({ key: "currentLanguage", value: lang });
    } catch (_) {}
    try {
      localStorage.setItem("currentLanguage", lang);
    } catch (_) {}
  }, [playClick]);

  const toggleVibration = useCallback(async () => {
    const newValue = !vibration;
    setVibration(newValue);
    playClick();
    if (newValue && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(80);
      } catch (_) {}
    }
    try {
      const { Prefs } = await getPreferences();
      if (Prefs) await Prefs.set({ key: "vibration", value: String(newValue) });
    } catch (_) {}
    try {
      localStorage.setItem("vibration", String(newValue));
    } catch (_) {}
  }, [vibration, playClick]);

  const toggleTheme = useCallback(async () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    playClick();
    if (typeof window !== "undefined") {
      const html = document.documentElement;
      if (newTheme === "dark") {
        html.classList.add("dark");
        html.classList.remove("light");
      } else {
        html.classList.remove("dark");
        html.classList.add("light");
      }
    }
    try {
      const { Prefs } = await getPreferences();
      if (Prefs) await Prefs.set({ key: "theme", value: newTheme });
    } catch (_) {}
    try {
      localStorage.setItem("theme", newTheme);
    } catch (_) {}
  }, [theme, playClick]);

  const playTypewriterTick = useCallback(() => {
    if (!isClient) return;
    audioEngine.playTypewriterTick();
  }, []);

  const stopAllAmbient = useCallback(() => {
    audioEngine.stopAmbient();
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
    }
  }, []);

  const resetTypewriterTick = useCallback(() => {
    audioEngine.resetTypewriter();
  }, []);

  // ─── Translator helper ─────────────────────────────────────────────────────

  const t = useCallback((key: keyof typeof TRANSLATIONS["ar"]): string => {
    return TRANSLATIONS[currentLanguage]?.[key] || TRANSLATIONS["ar"][key] || String(key);
  }, [currentLanguage]);

  const ctxValue = useMemo(() => ({
    isAudioOn,
    currentLanguage,
    vibration,
    theme,
    toggleAudio,
    changeLanguage,
    toggleVibration,
    toggleTheme,
    playClick,
    triggerHaptic,
    playTypewriterTick,
    stopAllAmbient,
    resetTypewriterTick,
    t,
  }), [
    isAudioOn, currentLanguage, vibration, theme,
    toggleAudio, changeLanguage, toggleVibration, toggleTheme,
    playClick, triggerHaptic, playTypewriterTick, stopAllAmbient, resetTypewriterTick, t,
  ]);

  return (
    <SettingsContext.Provider value={ctxValue}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
