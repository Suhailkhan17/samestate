import type {
  Cause,
  EmotionalState,
  LifeStage,
  ReactionType,
  ReportReason,
} from "@/integrations/supabase/db-types";

export const EMOTIONAL_STATES: { value: EmotionalState; label: string; hint: string }[] = [
  { value: "bored", label: "Bored", hint: "Nothing feels engaging" },
  { value: "empty", label: "Empty", hint: "Going through motions" },
  { value: "lonely", label: "Lonely", hint: "Surrounded but unseen" },
  { value: "burned_out", label: "Burned out", hint: "Running on fumes" },
  { value: "lost", label: "Lost", hint: "No clear direction" },
  { value: "unmotivated", label: "Unmotivated", hint: "Can't get started" },
  { value: "curious", label: "Curious", hint: "Searching for meaning" },
  { value: "stuck", label: "Stuck", hint: "Frozen in place" },
];

export const LIFE_STAGES: { value: LifeStage; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "graduate", label: "Recent graduate" },
  { value: "working_professional", label: "Working professional" },
  { value: "entrepreneur", label: "Entrepreneur" },
  { value: "freelancer", label: "Freelancer" },
  { value: "job_seeker", label: "Job seeker" },
];

export const CAUSES: { value: Cause; label: string }[] = [
  { value: "repetitive_routine", label: "Repetitive routine" },
  { value: "career_confusion", label: "Career confusion" },
  { value: "isolation", label: "Isolation" },
  { value: "no_meaningful_connections", label: "No meaningful connections" },
  { value: "creative_block", label: "Creative block" },
  { value: "relationship_issues", label: "Relationship issues" },
  { value: "other", label: "Something else" },
];

export const REACTIONS: { value: ReactionType; label: string }[] = [
  { value: "relatable", label: "Relatable" },
  { value: "i_feel_this_too", label: "I feel this too" },
  { value: "been_there", label: "Been there" },
  { value: "want_to_talk", label: "Want to talk" },
];

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "self_harm", label: "Self-harm concern" },
  { value: "inappropriate", label: "Inappropriate content" },
];

export function emotionLabel(v: EmotionalState | null | undefined) {
  return EMOTIONAL_STATES.find((s) => s.value === v)?.label ?? "—";
}
export function stageLabel(v: LifeStage | null | undefined) {
  return LIFE_STAGES.find((s) => s.value === v)?.label ?? "—";
}
export function causeLabel(v: Cause) {
  return CAUSES.find((c) => c.value === v)?.label ?? v;
}
