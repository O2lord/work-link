export type Role = 'owner' | 'worker' | 'admin' | 'account_manager'

export type ProfileStatus = 'pending' | 'approved' | 'rejected' | 'suspended'
export type ContractStatus = 'active' | 'paused' | 'terminated'
export type LogStatus = 'submitted' | 'reviewed' | 'disputed'
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type MatchStatus = 'active' | 'paused' | 'terminated'
export type DisputeStatus = 'open' | 'under_review' | 'resolved' | 'dismissed'

export interface Profile {
  id: string
  full_name: string
  role: Role
  status: ProfileStatus
  phone: string | null
  country: string | null
  created_at: string
}

export interface SocialEntry {
  platform: 'Twitter' | 'Telegram' | 'Discord' | 'WhatsApp'
  handle: string
}

export interface IntakeForm {
  id: string
  user_id: string
  platform: string | null
  has_account: boolean | null
  owner_country: string | null
  socials: SocialEntry[] | null
  login_email: string | null
  login_password: string | null
  submitted_at: string
}

export interface Match {
  id: string
  owner_id: string
  worker_id: string
  status: MatchStatus
  matched_on: string
  matched_by: string
  owner?: Profile
  worker?: Profile
}

export interface Contract {
  id: string
  match_id: string
  hourly_rate: number
  weekly_hours: number
  payment_day: string
  start_date: string
  status: ContractStatus
  match?: Match
}

export interface DailyLog {
  id: string
  contract_id: string
  worker_id: string
  log_date: string
  tasks_done: string
  hours_worked: number | null
  status: LogStatus
  submitted_at: string
  worker?: Profile
  contract?: Contract
}

export interface Payment {
  id: string
  contract_id: string
  payment_date: string
  gross_amount: number
  worker_share: number
  owner_share: number
  platform_fee: number
  status: PaymentStatus
  notes: string | null
  processed_by: string
  processed_at: string
  contract?: Contract
}

export interface Dispute {
  id: string
  contract_id: string
  raised_by: string
  reason: string
  status: DisputeStatus
  resolution: string | null
  created_at: string
  resolved_at: string | null
}