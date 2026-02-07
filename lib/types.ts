// TypeScript interfaces derived from actual test response structures

export interface PolicyIngestionResponse {
  status: 'success' | 'error'
  result: {
    extracted_rules: string[]
    policy_type: string
    thresholds: {
      spending_limit?: string
      reporting_period?: string
      [key: string]: any
    }
    rule_count: number
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

export interface FinancialViolation {
  violation_type: string
  transaction_id: string
  amount: number
  policy_reference: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
}

export interface HRViolation {
  violation_type: string
  employee_id: string
  policy_reference: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  department: string
}

export interface DataPrivacyViolation {
  violation_type: string
  data_type: string
  affected_records: number
  policy_reference: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
}

export type ViolationType = FinancialViolation | HRViolation | DataPrivacyViolation

export interface ComplianceScanResponse {
  status: 'success' | 'error'
  result: {
    total_violations: number
    violations_by_category: {
      financial: number
      hr: number
      data_privacy: number
    }
    scan_status: string
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

export interface NotificationResponse {
  status: 'success' | 'error'
  result: {
    notification_sent: boolean
    recipients: string[]
    audit_log_id: string
    timestamp: string
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

export interface Policy {
  id: string
  name: string
  type: string
  uploadDate: string
  extractionStatus: 'pending' | 'completed' | 'failed'
  ruleCount: number
  extractedRules: string[]
  thresholds?: Record<string, any>
}

export interface Violation {
  id: string
  type: string
  category: 'financial' | 'hr' | 'data_privacy'
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  status: 'pending' | 'confirmed' | 'dismissed'
  policyReference: string
  details: ViolationType
  timestamp: string
  reviewedBy?: string
  reviewedAt?: string
  decision?: string
}

export interface AuditLogEntry {
  id: string
  action: 'scan' | 'confirm' | 'dismiss' | 'policy_upload' | 'notification'
  violationId?: string
  userId: string
  timestamp: string
  details: string
  metadata?: Record<string, any>
}

export const AGENT_IDS = {
  POLICY_INGESTION: '6987147363a302c065bb2eb0',
  COMPLIANCE_COORDINATOR: '698714cc7cb8b4b07064bd31',
  FINANCIAL_COMPLIANCE: '698714997cb8b4b07064bd2e',
  HR_COMPLIANCE: '698714a8fab98c022744c8de',
  DATA_PRIVACY: '698714b9a4a9a60ad5d1a032',
  NOTIFICATION_AUDIT: '698714dfac656e12d31c5212'
} as const

export const RAG_CONFIG = {
  RAG_ID: '69871468de7de278e55d2cce',
  RAG_NAME: 'compliancepolicykbc7bl'
} as const
