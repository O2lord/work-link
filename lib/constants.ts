import { NavbarItemType } from "@/types/Navbar.type";

// ─── Roles ────────────────────────────────────────────────────────────────────

export const ROLES = ['owner', 'worker', 'admin', 'account_manager'] as const
export type Role = (typeof ROLES)[number]

// ─── Statuses ─────────────────────────────────────────────────────────────────

export const PROFILE_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const
export type ProfileStatus = (typeof PROFILE_STATUSES)[number]

export const CONTRACT_STATUSES = ['active', 'paused', 'terminated'] as const
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]

export const LOG_STATUSES = ['submitted', 'reviewed', 'disputed'] as const
export type LogStatus = (typeof LOG_STATUSES)[number]

export const PAYMENT_STATUSES = ['pending', 'processing', 'completed', 'failed'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const MATCH_STATUSES = ['active', 'paused', 'terminated'] as const
export type MatchStatus = (typeof MATCH_STATUSES)[number]

export const DISPUTE_STATUSES = ['open', 'under_review', 'resolved', 'dismissed'] as const
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number]

// ─── Payment config ───────────────────────────────────────────────────────────

export const PAYMENT_DAY = 'wednesday' as const

/** Percentage of gross earnings each party receives */
export const PAYMENT_SPLITS = {
  worker: 0.3,
  owner: 0.4,
  platform: 0.3,
} as const

export const HOURLY_RATE_MIN = 15
export const HOURLY_RATE_MAX = 18
export const HOURLY_RATE_DEFAULT = 16
export const WEEKLY_HOURS_DEFAULT = 40

// ─── Role → dashboard route map ───────────────────────────────────────────────

export const DASHBOARD_ROUTES: Record<Role, string> = {
  owner: '/owner/dashboard',
  worker: '/worker/dashboard',
  admin: '/admin/dashboard',
  account_manager: '/account_manager/dashboard',
}

// ─── Account types (owner intake form) ───────────────────────────────────────

export const ACCOUNT_TYPES = [
  'Task platform (e.g. Remotasks, Scale AI)',
  'Trading account',
  'Freelance account (Upwork, Fiverr)',
  'Social media account',
  'E-commerce store',
  'Other',
] as const

// ─── Nigerian states ──────────────────────────────────────────────────────────

export const NIGERIA_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT (Abuja)',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
] as const

// ─── Supabase storage buckets ─────────────────────────────────────────────────

export const STORAGE_BUCKETS = {
  identityDocs: 'identity-docs',
  profilePhotos: 'profile-photos',
  paymentReceipts: 'payment-receipts',
} as const

// ─── Pagination defaults ──────────────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// ─── App metadata ─────────────────────────────────────────────────────────────

export const APP_NAME = 'WorkLink'
export const APP_DESCRIPTION = 'Connecting diaspora account owners with Nigerian workers'

// ─── Navbar items ─────────────────────────────────────────────────────────────

export const NAVBAR_ITEMS: NavbarItemType[] = [
  {
    label: "Admin",
    link: "/admin",
  },
  {
    label: "Owner",
    link: "/owner",
  },
  {
    label: "Worker",
    link: "/worker",
  },
];