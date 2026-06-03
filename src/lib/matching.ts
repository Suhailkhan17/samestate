import type { Profile } from "@/integrations/supabase/db-types";

/**
 * Emotional similarity score between two profiles, 0..100.
 *   emotional state match    → 50
 *   life stage match         → 20
 *   shared causes (Jaccard)  → up to 30
 */
export function similarityScore(a: Profile, b: Profile): number {
  let score = 0;
  if (a.emotional_state && a.emotional_state === b.emotional_state) score += 50;
  if (a.life_stage && a.life_stage === b.life_stage) score += 20;

  const setA = new Set(a.causes ?? []);
  const setB = new Set(b.causes ?? []);
  if (setA.size || setB.size) {
    const inter = [...setA].filter((c) => setB.has(c)).length;
    const union = new Set([...setA, ...setB]).size;
    score += Math.round((inter / union) * 30);
  }
  return Math.min(100, score);
}
