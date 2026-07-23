// ─── Shared game types — field names match cases.json exactly ────────────────

export interface RevealPayload {
  ui_message: string;
  score_bonus: number;
  sfx_key: "reveal_low" | "reveal_medium" | "reveal_high" | "reveal_critical";
  new_evidence_id?: string;
  suspect_id?: string;
  unlocked_question_id?: string;
  stress_delta?: number;
}

export interface Connection {
  id?: string;
  connects_to_id: string;
  is_bidirectional?: boolean;
  reveal_type: "new_evidence" | "dialogue_unlock" | "suspect_stress_delta";
  reveal_payload: RevealPayload;
}

export interface UnlockCondition {
  type: string;
  description: string;
  hotspot_id?: string;
  suspect_id?: string;
  required_stress_min?: number;
  required_pair?: string[];
}

export interface EvidenceItem {
  id: string;
  type: "video" | "physical_object" | "digital_device" | "document";
  title: string;
  title_en: string;
  short_desc: string;
  full_desc?: string;
  asset?: string;
  asset_fallback?: string;
  is_initially_available: boolean;
  is_locked: boolean;
  unlock_condition?: UnlockCondition | null;
  found_at_location?: string;
  story_timestamp: string | null;
  board_pin_color: string;
  tags?: string[];
  connections: Connection[];
}

export interface DialogueReveal {
  type: string;
  hint_evidence_id?: string;
  suspect_id?: string;
  unlocked_question_id?: string;
  ui_message: string;
}

export interface DialogueOption {
  id: string;
  label: string;
  stress_delta: number;
  requires_evidence_ids: string[];
  requires_connection_pairs: string[][];
  is_locked: boolean;
  next_node_id: string;
  reveals: DialogueReveal | null;
}

export interface DialogueNode {
  speaker: string;
  text: string;
  emotion: string;
  is_confession_node?: boolean;
  is_key_witness_node?: boolean;
  auto_unlocks_evidence_id?: string;
  reveals?: DialogueReveal;
  options: DialogueOption[];
}

export interface StressMeter {
  initial_value: number;
  current_value: number;
  max_value: number;
  confession_threshold: number;
  breakdown_threshold: number;
  decay_rate_per_idle_second: number;
  ui_color_low: string;
  ui_color_mid: string;
  ui_color_high: string;
}

export interface Suspect {
  id: string;
  name: string;
  name_en: string;
  role: string;
  bio: string;
  is_guilty: boolean;
  avatar_asset?: string;
  avatar_fallback?: string;
  chat_bg_asset?: string;
  stress_meter: StressMeter;
  dialogue_tree: {
    initial_node_id: string;
    fallback_node_id: string;
    nodes: Record<string, DialogueNode>;
  };
  confession: {
    required_stress_min: number;
    required_node_id: string;
    is_triggered_by_node: string;
  };
}

export interface AccusationChoice {
  id: string;
  text?: string;
  display_name?: string;
  is_correct?: boolean;
}

export interface AccusationOptions {
  suspects: AccusationChoice[];
  motives: AccusationChoice[];
  methods: AccusationChoice[];
  locations: AccusationChoice[];
}

export interface RatingCriterion {
  id: string;
  condition: { all_correct: boolean; min_score: number };
  label: string;
  message: string;
  stars: number;
}

export interface Solution {
  culprit_id: string;
  motive_id: string;
  method_id: string;
  location_id: string;
  decisive_evidence_ids: string[];
  full_explanation: string;
  rating_criteria: RatingCriterion[];
}

export interface CaseMeta {
  title: string;
  title_en: string;
  subtitle: string;
  description: string;
  background_story: string;
  difficulty: string;
  difficulty_score: number;
  estimated_time_minutes: number;
  max_score: number;
  penalty_wrong_accusation_pts: number;
  theme_tags: string[];
  is_locked: boolean;
  sort_order: number;
}

export interface PlayerStateDefaults {
  score: number;
  accusations_remaining: number;
  timer_seconds_elapsed?: number;
  collected_evidence_ids: string[];
  board_placed_evidence_ids: string[];
  connected_pairs: string[][];
  revealed_evidence_ids: string[];
}

export interface CaseData {
  id: string;
  meta: CaseMeta;
  player_state_defaults: PlayerStateDefaults;
  accusation_options: AccusationOptions;
  evidence: EvidenceItem[];
  suspects: Suspect[];
  solution: Solution;
}

export interface CasesFile {
  game_meta: { name: string; name_en: string };
  cases: CaseData[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function pairKey(a: string, b: string): string {
  return [a, b].sort().join("--");
}

export const TYPE_ICONS: Record<EvidenceItem["type"], string> = {
  video: "🎥",
  physical_object: "📦",
  digital_device: "💾",
  document: "📄",
};

export const REVEAL_TYPE_ICONS: Record<Connection["reveal_type"], string> = {
  new_evidence: "💥",
  dialogue_unlock: "🔍",
  suspect_stress_delta: "📊",
};

export function formatTimestamp(ts: string | null): string {
  if (!ts) return "";
  try {
    const d = new Date(ts);
    return `${d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" })} ${d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}`;
  } catch {
    return ts;
  }
}
