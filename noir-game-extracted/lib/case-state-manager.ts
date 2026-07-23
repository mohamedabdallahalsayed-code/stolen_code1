// ─── Case State Manager — Per-case progress isolation ─────────────────────────
// Manages which case is selected, tracks per-case completion state, and
// provides a clean API for the router (ClientDashboard) to decide what to show.

const SELECTED_CASE_KEY = "noir_selected_case";
const CASE_PROGRESS_KEY = (id: string) => `noir_progress_${id}`;

export interface CaseProgress {
  isCompleted: boolean;
  stars: number; // 0-3
  finalScore: number;
  completedAt: number | null; // timestamp
}

const DEFAULT_PROGRESS: CaseProgress = {
  isCompleted: false,
  stars: 0,
  finalScore: 0,
  completedAt: null,
};

// ─── Selection ────────────────────────────────────────────────────────────────

export function getSelectedCaseId(): string | null {
  try {
    return localStorage.getItem(SELECTED_CASE_KEY);
  } catch {
    return null;
  }
}

export function setSelectedCaseId(id: string | null): void {
  try {
    if (id === null) {
      localStorage.removeItem(SELECTED_CASE_KEY);
    } else {
      localStorage.setItem(SELECTED_CASE_KEY, id);
    }
  } catch { /* ignore */ }
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export function getCaseProgress(caseId: string): CaseProgress {
  try {
    const raw = localStorage.getItem(CASE_PROGRESS_KEY(caseId));
    if (!raw) return { ...DEFAULT_PROGRESS };
    return { ...DEFAULT_PROGRESS, ...(JSON.parse(raw) as Partial<CaseProgress>) };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function setCaseProgress(caseId: string, progress: Partial<CaseProgress>): void {
  try {
    const existing = getCaseProgress(caseId);
    localStorage.setItem(CASE_PROGRESS_KEY(caseId), JSON.stringify({ ...existing, ...progress }));
  } catch { /* ignore */ }
}

export function markCaseCompleted(caseId: string, stars: number, finalScore: number): void {
  setCaseProgress(caseId, {
    isCompleted: true,
    stars,
    finalScore,
    completedAt: Date.now(),
  });
}

// ─── Unlock Logic ─────────────────────────────────────────────────────────────
// Cases 002+ are unlocked by completing the previous case.
// Case 001 is always available.

export function isCaseUnlocked(caseId: string, allCaseIds: string[]): boolean {
  // 🔓 Temporarily unlocked all cases for testing/demo purposes.
  // Revert to sequential unlocking in production by checking: getCaseProgress(prevId).isCompleted
  return true;
}

// ─── Reset ────────────────────────────────────────────────────────────────────

export function clearAllProgress(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("noir_") || k.startsWith("detective-scratchpad"))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}

export function clearCaseProgress(caseId: string): void {
  try {
    const keysToRemove = [
      `noir_progress_${caseId}`,
      `noir_game_state_${caseId}`,
      `noir_board_state_${caseId}`,
    ];
    keysToRemove.forEach((k) => { try { localStorage.removeItem(k); } catch { /* ok */ } });
  } catch { /* ignore */ }
}
