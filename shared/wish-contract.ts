export type RiskLevel = "low" | "medium" | "high";

export type WishAxis =
  | "person"
  | "intent"
  | "outcome"
  | "time"
  | "quality"
  | "path"
  | "cost"
  | "agency";

export interface RiskItem {
  axis: WishAxis;
  label: string;
  level: RiskLevel;
  reason: string;
}

export interface WishQuestion {
  id: string;
  axis: WishAxis;
  prompt: string;
  options: string[];
  customPlaceholder?: string;
  allowCustom: boolean;
}

export interface WishAudit {
  requestId: string;
  intentSummary: string;
  riskItems: RiskItem[];
  adjustmentScenarios: string[];
  questions: WishQuestion[];
  continuationToken: string;
  engineMode: "ai" | "rules";
}

export interface WishAnswer {
  questionId: string;
  value: string;
}

export interface WishSpec {
  beneficiary: string;
  underlyingIntent: string;
  realWorldOutcome: string;
  timeframe: string;
  duration: string;
  qualityFloor: string[];
  allowedPaths: string[];
  forbiddenCosts: string[];
  nonVacuousEvent: string;
  consentRequirement: string;
  confirmedAssumptions: string[];
}

export interface WishResult {
  requestId: string;
  finalPrayer: string;
  lockedSafeguards: string[];
  residualRisks: string[];
  verificationStatus: "passed" | "repaired" | "needs_judgment";
  resultToken: string;
  engineMode: "ai" | "rules";
}

export interface ConfirmedWish {
  id: string;
  finalPrayer: string;
  lockedSafeguards: string[];
  residualRisks: string[];
  createdAt: string;
  updatedAt: string;
}
