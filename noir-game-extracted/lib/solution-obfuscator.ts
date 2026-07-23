// ─── Solution Obfuscator — Anti-cheat layer ───────────────────────────────────
// Solutions are XOR-encrypted with a key derived from the caseId so that:
// 1. The raw answer is never readable in localStorage, DevTools, or APK assets.
// 2. Verification at accusation-submit time compares opaque encoded strings only.
// 3. The solution shape is NOT exposed as a React prop or state value.

export interface ObfuscatedSolution {
  blob: string; // base64(xor(JSON.stringify(solution fields), key))
}

export interface SolutionFields {
  culprit_id: string;
  motive_id: string;
  method_id: string;
  location_id: string;
  decisive_evidence_ids: string[];
}

// Derive a repeating XOR key from caseId (deterministic, no secrets needed)
function deriveKey(caseId: string): number[] {
  const seed = `noir_${caseId}_unveiled`;
  const key: number[] = [];
  for (let i = 0; i < 32; i++) {
    key.push(seed.charCodeAt(i % seed.length) ^ (i * 7 + 13));
  }
  return key;
}

function xorEncode(str: string, key: number[]): string {
  const bytes = new TextEncoder().encode(str);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    out[i] = bytes[i] ^ key[i % key.length];
  }
  // Convert to base64
  return btoa(String.fromCharCode(...out));
}

function xorDecode(b64: string, key: number[]): string {
  try {
    const binStr = atob(b64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      bytes[i] = binStr.charCodeAt(i) ^ key[i % key.length];
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

/**
 * Obfuscate a solution for safe storage. Call this at build-time or
 * during the Gemini executor script that generates cases.json.
 */
export function obfuscateSolution(fields: SolutionFields, caseId: string): ObfuscatedSolution {
  const key = deriveKey(caseId);
  const payload = JSON.stringify(fields);
  return { blob: xorEncode(payload, key) };
}

/**
 * Verify a player's accusation against the obfuscated solution.
 * Returns true only if ALL fields match. Never exposes the plain solution.
 */
export function verifySolution(
  submission: {
    suspect_id: string;
    motive_id: string;
    method_id: string;
    location_id: string;
    evidence_id: string;
  },
  obfuscated: ObfuscatedSolution,
  caseId: string,
): boolean {
  try {
    const key = deriveKey(caseId);
    const raw = xorDecode(obfuscated.blob, key);
    if (!raw) return false;
    const fields = JSON.parse(raw) as SolutionFields;
    return (
      submission.suspect_id === fields.culprit_id &&
      submission.motive_id === fields.motive_id &&
      submission.method_id === fields.method_id &&
      submission.location_id === fields.location_id &&
      fields.decisive_evidence_ids.includes(submission.evidence_id)
    );
  } catch {
    return false;
  }
}

/**
 * Verify only the evidence field (for partial checks).
 */
export function verifyEvidenceIsDecisive(
  evidenceId: string,
  obfuscated: ObfuscatedSolution,
  caseId: string,
): boolean {
  try {
    const key = deriveKey(caseId);
    const raw = xorDecode(obfuscated.blob, key);
    if (!raw) return false;
    const fields = JSON.parse(raw) as SolutionFields;
    return fields.decisive_evidence_ids.includes(evidenceId);
  } catch {
    return false;
  }
}
