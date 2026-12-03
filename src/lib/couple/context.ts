import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export interface Couple {
  id: string;
  partner_a: string;
  partner_b: string;
  name_a: string;
  name_b: string;
  start_date: string;
  title: string;
  score_round?: string;
}

export interface CoupleMessage {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  edited_at?: string | null;
  deleted_at?: string | null;
  delivered_at?: string | null;
  read_at?: string | null;
}

export interface LoveEvent {
  id: string;
  actor_id: string;
  kind: "love" | "pout";
  created_at: string;
}

export interface CoupleSnapshot {
  couple: Couple;
  photos: { left: string | null; right: string | null };
  messages: CoupleMessage[];
  events: LoveEvent[];
  score: { good: number; bad: number };
}

interface CoupleContextValue {
  configured: boolean;
  user: User | null;
  loading: boolean;
  error: string;
  syncStatus: string;
  readOnly: boolean;
  lastSyncedAt: string | null;
  cacheWarning: string;
  partnerActivity: PartnerActivity | null;
  activityStatus: "checking" | "available" | "unavailable";
  snapshot: CoupleSnapshot | null;
  retry: () => void;
  signOut: () => Promise<void>;
  sendMessage: (id: string, body: string) => Promise<void>;
  editMessage: (id: string, body: string, editedAt: string | null) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  markMessageSeen: (message: CoupleMessage) => Promise<void>;
  loadOlderMessages: () => void;
  showLatestMessages: () => void;
  viewingHistory: boolean;
  messagesLoading: boolean;
  hasOlderMessages: boolean;
  addScore: (kind: "love" | "pout") => Promise<void>;
  resetScore: () => Promise<void>;
  savePhoto: (side: "left" | "right", image: string) => Promise<void>;
  saveStory: (date: string, title: string) => Promise<void>;
}

export interface PartnerActivity {
  online: boolean;
  last_active_at: string | null;
  server_now: string;
  fetchedAt: number;
}

export const CoupleContext = createContext<CoupleContextValue | null>(null);

export function useCouple() {
  const context = useContext(CoupleContext);
  if (!context) throw new Error("CoupleProvider is missing");
  return context;
}

export function partnerName(couple: Couple, userId: string) {
  return userId === couple.partner_a ? couple.name_a : couple.name_b;
}
