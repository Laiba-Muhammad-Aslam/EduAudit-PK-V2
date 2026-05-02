export enum BudgetStatus {
  WITHIN_LIMIT = 'within_limit',
  EXCEEDS_LIMIT = 'exceeds_limit'
}

export interface DetectedIssue {
  item: string;
  issue: string;
  cost: number;
  priority: string;
  color_code: string;
  impact_score: number;
}

export interface SchoolInfo {
  name: string;
  emis: string;
}

export interface AuditAnalysis {
  school_info: SchoolInfo;
  total_cost: number;
  budget_status: BudgetStatus;
  detected_issues: DetectedIssue[];
  fraud_check_status: 'VERIFIED_AUTHENTIC' | 'FLAGGED';
  fraud_description: string;
  priority_score: number;
  english_report: string;
  urdu_report: string;
  roman_urdu_report: string;
  official_summary: string;
}
