// docs/contracts/domain-types.ts
// Authoritative TypeScript contracts for Talim-Pal (Harihara Technical Solutions and Enterprises Pvt. Ltd.)

export type UserRole =
  | 'operator'
  | 'institute'
  | 'rental_provider'
  | 'contractor'
  | 'admin';

export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export type HeaderComplianceState =
  | 'guest'
  | 'unverified'
  | 'pending_review'
  | 'compliant'
  | 'expired';

export type VerificationSubjectType = 'person' | 'equipment';

export type VerificationDocumentType =
  | 'dotm_license'
  | 'ctevt_certificate'
  | 'bluebook'
  | 'osh_pass'
  | 'trainer_cert'
  | 'fitness_tax_clearance';

export type VerificationStatus =
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'expired';

export type EquipmentCategory =
  | 'excavator'
  | 'backhoe'
  | 'crane'
  | 'tipper'
  | 'loader'
  | 'roller'
  | '18_wheeler'
  | '4_wheeler'
  | '2_wheeler'
  | 'other';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone_number: string | null;
  date_of_birth: string | null;
  role: UserRole;
  subscription_tier: SubscriptionTier;
  organization_name: string | null;
  max_seats: number;
  is_verified_provider: boolean;
  created_at: string;
}

export interface VerificationRecord {
  id: string;
  user_id: string;
  enterprise_id: string | null;
  subject_type: VerificationSubjectType;
  subject_name: string;
  subject_dob: string | null;
  registration_number: string | null;
  document_type: VerificationDocumentType;
  document_number: string;
  document_url: string;
  expires_at: string | null;
  verification_status: VerificationStatus;
  reviewer_notes: string | null;
  created_at: string;
}

export interface EquipmentListing {
  id: string;
  provider_id: string;
  title: string; // UI Rule: Render title/model in PAL Orange (#FF7A00)
  equipment_type: EquipmentCategory;
  registration_number: string;
  state_province: string;
  district: string;
  city: string;
  rate_hourly_npr: number | null;
  rate_daily_npr: number;
  operator_included: boolean;
  provider_rating: number;
  verification_id: string | null;
  is_compliance_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export interface CourseModuleSlide {
  id: string;
  type: 'video' | 'quiz';
  title: string;
  media_url?: string;
  min_watch_percent?: number;
  question?: string;
  options?: string[];
  correct_option_index?: number;
}

export interface StudioCourse {
  id: string;
  author_id: string;
  title: string;
  trade_category: string;
  ctevt_code: string | null;
  is_ohs_compliant: boolean;
  is_free: boolean;
  price_npr: number;
  passing_threshold: number; // Default 80
  validity_days: number; // Provider-set expiry window for issued QR Passports
  modules_json: CourseModuleSlide[];
  is_published: boolean;
  created_at: string;
}

export interface TrainingVoucher {
  id: string;
  code: string;
  course_id: string;
  created_by: string;
  redeemed_by: string | null;
  is_redeemed: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface InquiryRecord {
  id: string;
  sender_id: string;
  provider_id: string;
  target_type: 'equipment' | 'training';
  equipment_id: string | null;
  course_id: string | null;
  message: string;
  contact_phone: string | null;
  status: 'open' | 'replied' | 'closed';
  created_at: string;
}

export interface OshPassport {
  id: string;
  operator_id: string;
  enterprise_id: string | null;
  course_id: string | null;
  qr_code_hash: string;
  is_active: boolean;
  valid_until: string;
  created_at: string;
}

export interface SiteGateInspectionResult {
  access_granted: boolean;
  verdict: 'ACCESS GRANTED' | 'ACCESS DENIED';
  operator_name: string | null;
  valid_until: string | null;
  missing_compliance_details: string[];
  checked_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  category: 'bug_report' | 'compliance_help' | 'subscription' | 'general';
  subject: string;
  description: string;
  page_path: string | null;
  status: 'open' | 'in_progress' | 'resolved';
  created_at: string;
}
