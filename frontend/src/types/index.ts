export interface Scan {
  id: string
  user_id: string
  target_url: string
  target_type: 'github' | 'domain' | 'code'
  scan_type: 'full' | 'quick' | 'code_only' | 'headers_only'
  status: 'queued' | 'running' | 'completed' | 'failed'
  risk_score: number
  created_at: string
  completed_at: string | null
  vulnerability_count: number
  share_token?: string
}

export interface Vulnerability {
  id: string
  scan_id: string
  module: string
  title: string
  description: string | null
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  file_path: string | null
  line_number: number | null
  cve_id: string | null
  fix_suggestion: string | null
  status: 'open' | 'fixed' | 'ignored'
  created_at: string
}

export interface ScanDetail {
  scan: Scan
  vulnerabilities: Vulnerability[]
  logs: ScanLog[]
}

export interface ScanLog {
  message: string
  level: string
  timestamp: string
}

export interface DashboardStats {
  total_scans: number
  open_vulnerabilities: number
  fixed_issues: number
  avg_risk_score: number
  scans_today: number
  critical_count: number
  high_count: number
  medium_count: number
  low_count: number
}

export interface TrendData {
  date: string
  risk_score: number
  target: string
}

export interface ScanFormData {
  target_url: string
  target_type: 'github' | 'domain' | 'code'
  scan_type: 'full' | 'quick' | 'code_only' | 'headers_only'
  consent_given: boolean
  code_content?: string
}
