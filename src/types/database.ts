export type UserRole = "user" | "admin";

export type SkillKind = "teach" | "learn";

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export type OfferingStatus = "active" | "paused";

export type BookingStatus =
  | "requested"
  | "accepted"
  | "declined"
  | "cancelled"
  | "completed"
  | "disputed";

export type CreditLedgerType =
  | "welcome_bonus"
  | "daily_bonus"
  | "escrow_hold"
  | "escrow_release"
  | "refund"
  | "admin_adjust";

export interface AppSetting {
  key: string;
  value: number;
  description: string | null;
}

export interface Area {
  id: string;
  name: string;
  zone: string;
}

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  area_id: string | null;
  role: UserRole;
  is_banned: boolean;
  is_demo: boolean;
  onboarded: boolean;
  created_at: string;
}

export interface ProfilePrivate {
  user_id: string;
  phone: string | null;
  contact_note: string | null;
  last_refill_date: string | null;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface UserSkill {
  user_id: string;
  skill_id: string;
  kind: SkillKind;
  level: SkillLevel | null;
}

export interface Offering {
  id: string;
  teacher_id: string;
  skill_id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  status: OfferingStatus;
  created_at: string;
}

export interface Booking {
  id: string;
  offering_id: string;
  teacher_id: string;
  learner_id: string;
  status: BookingStatus;
  scheduled_at: string;
  meeting_room: string | null;
  meeting_url: string | null;
  credits: number;
  teacher_confirmed: boolean;
  learner_confirmed: boolean;
  created_at: string;
  completed_at: string | null;
}

export interface CreditLedgerEntry {
  id: string;
  user_id: string;
  amount: number;
  type: CreditLedgerType;
  booking_id: string | null;
  note: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface BookingFile {
  id: string;
  booking_id: string;
  uploader_id: string;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  mime_type: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface ProfileRatingView {
  reviewee_id: string;
  average_rating: number;
  review_count: number;
}

export interface PublicStats {
  members_count: number;
  completed_sessions_count: number;
  skills_count: number;
}
