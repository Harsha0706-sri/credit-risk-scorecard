export interface ApplicantFeatures {
  LIMIT_BAL: number;
  SEX: number;
  EDUCATION: number;
  MARRIAGE: number;
  AGE: number;
  PAY_0: number;
  PAY_2: number;
  PAY_3: number;
  PAY_4: number;
  PAY_5: number;
  PAY_6: number;
  BILL_AMT1: number;
  BILL_AMT2: number;
  BILL_AMT3: number;
  BILL_AMT4: number;
  BILL_AMT5: number;
  BILL_AMT6: number;
  PAY_AMT1: number;
  PAY_AMT2: number;
  PAY_AMT3: number;
  PAY_AMT4: number;
  PAY_AMT5: number;
  PAY_AMT6: number;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | string;

export interface HealthResponse {
  status: string;
  model: string;
}

export interface PredictResponse {
  prediction_id: string;
  model: string;
  probability_default: number;
  credit_score: number;
  risk_level: RiskLevel;
  academic_demo?: boolean;
}

export interface BatchApplicantResult extends ApplicantFeatures {
  prediction: number;
  prediction_label: string;
  probability: number;
  credit_score: number;
  risk_level: RiskLevel;
}

export interface BatchPredictResponse {
  total_applicants: number;
  results: BatchApplicantResult[];
}

export interface GlobalShapFeature {
  feature: string;
  mean_abs_shap: number;
}

export interface GlobalExplanationResponse {
  type: 'global' | string;
  features: GlobalShapFeature[];
}

export interface IndividualShapFeature {
  feature: string;
  shap_value: number;
}

export interface IndividualExplanationResponse {
  type: 'individual' | string;
  probability_default: number;
  features: IndividualShapFeature[];
}

export interface FairnessGroupMetrics {
  sample_size: number;
  selection_rate: number;
  true_positive_rate: number;
  false_positive_rate: number;
  false_negative_rate: number;
}

export interface FairnessAttributeReport {
  attribute: string;
  threshold: number;
  demographic_parity_difference: number;
  equal_opportunity_difference: number;
  equalized_odds_difference: number;
  disparate_impact_ratio: number;
  groups: Record<string, FairnessGroupMetrics>;
}

export type FairnessResponse = Record<string, FairnessAttributeReport>;

export interface ModelMetricEntry {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  pr_auc?: number;
  confusion_matrix: number[][];
}

export interface MetricsResponse {
  dataset: string;
  target: string;
  best_model: string;
  features: string[];
  categorical_features: string[];
  numeric_features: string[];
  test_size: number;
  random_state: number;
  xgboost_available: boolean;
  metrics: Record<string, ModelMetricEntry>;
}

export interface PredictionHistoryEntry {
  id: string;
  applicantId: string;
  source: 'individual' | 'batch';
  prediction: number;
  predictionLabel: string;
  probabilityDefault: number;
  creditScore: number | null;
  riskLevel: RiskLevel;
  model: string;
  timestamp: string;
  features: ApplicantFeatures;
}
