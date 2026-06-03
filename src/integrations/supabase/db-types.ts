// Minimal hand-written types. Replace with `supabase gen types typescript` for full coverage.
export type EmotionalState =
  | "bored" | "empty" | "lonely" | "burned_out"
  | "lost" | "unmotivated" | "curious" | "stuck";

export type LifeStage =
  | "student" | "graduate" | "working_professional"
  | "entrepreneur" | "freelancer" | "job_seeker";

export type Cause =
  | "repetitive_routine" | "career_confusion" | "isolation"
  | "no_meaningful_connections" | "creative_block" | "relationship_issues" | "other";

export type ReactionType = "relatable" | "i_feel_this_too" | "been_there" | "want_to_talk";
export type ReportReason = "harassment" | "spam" | "self_harm" | "inappropriate";

export interface Profile {
  id: string;
  user_id: string;
  display_handle: string;
  emotional_state: EmotionalState;
  life_stage: LifeStage;
  causes: Cause[];
  bio: string;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface Story {
  id: string;
  user_id: string;
  title: string;
  content: string;
  emotional_tags: EmotionalState[];
  created_at: string;
}

export interface Reaction {
  id: string;
  story_id: string;
  user_id: string;
  reaction_type: ReactionType;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
  last_message_at: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_user_id: string | null;
  target_story_id: string | null;
  target_message_id: string | null;
  reason: ReportReason;
  notes: string | null;
  created_at: string;
}

export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      stories: { Row: Story; Insert: Partial<Story>; Update: Partial<Story> };
      reactions: { Row: Reaction; Insert: Partial<Reaction>; Update: Partial<Reaction> };
      conversations: { Row: Conversation; Insert: Partial<Conversation>; Update: Partial<Conversation> };
      messages: { Row: Message; Insert: Partial<Message>; Update: Partial<Message> };
      reports: { Row: Report; Insert: Partial<Report>; Update: Partial<Report> };
    };
  };
};
