import { ApplicantFeatures } from '../types/api';

export const REQUIRED_FEATURE_KEYS: (keyof ApplicantFeatures)[] = [
  'LIMIT_BAL',
  'SEX',
  'EDUCATION',
  'MARRIAGE',
  'AGE',
  'PAY_0',
  'PAY_2',
  'PAY_3',
  'PAY_4',
  'PAY_5',
  'PAY_6',
  'BILL_AMT1',
  'BILL_AMT2',
  'BILL_AMT3',
  'BILL_AMT4',
  'BILL_AMT5',
  'BILL_AMT6',
  'PAY_AMT1',
  'PAY_AMT2',
  'PAY_AMT3',
  'PAY_AMT4',
  'PAY_AMT5',
  'PAY_AMT6',
];

export interface SelectOption {
  value: number;
  label: string;
}

export const SEX_OPTIONS: SelectOption[] = [
  { value: 1, label: '1 — Male' },
  { value: 2, label: '2 — Female' },
];

export const EDUCATION_OPTIONS: SelectOption[] = [
  { value: 1, label: '1 — Graduate School' },
  { value: 2, label: '2 — University' },
  { value: 3, label: '3 — High School' },
  { value: 4, label: '4 — Others' },
];

export const MARRIAGE_OPTIONS: SelectOption[] = [
  { value: 1, label: '1 — Married' },
  { value: 2, label: '2 — Single' },
  { value: 3, label: '3 — Others' },
];

export const REPAYMENT_STATUS_OPTIONS: SelectOption[] = [
  { value: -2, label: '-2 — No Consumption' },
  { value: -1, label: '-1 — Paid in Full' },
  { value: 0, label: '0 — Revolving Credit (On Time)' },
  { value: 1, label: '1 — Payment Delay (1 Month)' },
  { value: 2, label: '2 — Payment Delay (2 Months)' },
  { value: 3, label: '3 — Payment Delay (3 Months)' },
  { value: 4, label: '4 — Payment Delay (4 Months)' },
  { value: 5, label: '5 — Payment Delay (5 Months)' },
  { value: 6, label: '6 — Payment Delay (6 Months)' },
  { value: 7, label: '7 — Payment Delay (7 Months)' },
  { value: 8, label: '8 — Payment Delay (8 Months)' },
  { value: 9, label: '9 — Payment Delay (9+ Months)' },
];

export const PAY_FIELDS: { key: keyof ApplicantFeatures; label: string; month: string }[] = [
  { key: 'PAY_0', label: 'PAY_0 · Current Month', month: 'September (Most Recent)' },
  { key: 'PAY_2', label: 'PAY_2 · 1 Month Ago', month: 'August' },
  { key: 'PAY_3', label: 'PAY_3 · 2 Months Ago', month: 'July' },
  { key: 'PAY_4', label: 'PAY_4 · 3 Months Ago', month: 'June' },
  { key: 'PAY_5', label: 'PAY_5 · 4 Months Ago', month: 'May' },
  { key: 'PAY_6', label: 'PAY_6 · 5 Months Ago', month: 'April' },
];

export const BILL_FIELDS: { key: keyof ApplicantFeatures; label: string; month: string }[] = [
  { key: 'BILL_AMT1', label: 'BILL_AMT1 · September Bill', month: 'Most Recent Statement' },
  { key: 'BILL_AMT2', label: 'BILL_AMT2 · August Bill', month: '1 Month Prior' },
  { key: 'BILL_AMT3', label: 'BILL_AMT3 · July Bill', month: '2 Months Prior' },
  { key: 'BILL_AMT4', label: 'BILL_AMT4 · June Bill', month: '3 Months Prior' },
  { key: 'BILL_AMT5', label: 'BILL_AMT5 · May Bill', month: '4 Months Prior' },
  { key: 'BILL_AMT6', label: 'BILL_AMT6 · April Bill', month: '5 Months Prior' },
];

export const PAY_AMT_FIELDS: { key: keyof ApplicantFeatures; label: string; month: string }[] = [
  { key: 'PAY_AMT1', label: 'PAY_AMT1 · September Payment', month: 'Most Recent Payment' },
  { key: 'PAY_AMT2', label: 'PAY_AMT2 · August Payment', month: '1 Month Prior' },
  { key: 'PAY_AMT3', label: 'PAY_AMT3 · July Payment', month: '2 Months Prior' },
  { key: 'PAY_AMT4', label: 'PAY_AMT4 · June Payment', month: '3 Months Prior' },
  { key: 'PAY_AMT5', label: 'PAY_AMT5 · May Payment', month: '4 Months Prior' },
  { key: 'PAY_AMT6', label: 'PAY_AMT6 · April Payment', month: '5 Months Prior' },
];

export const DEFAULT_APPLICANT_FEATURES: ApplicantFeatures = {
  LIMIT_BAL: 120000,
  SEX: 2,
  EDUCATION: 2,
  MARRIAGE: 1,
  AGE: 34,
  PAY_0: 0,
  PAY_2: 0,
  PAY_3: 0,
  PAY_4: 0,
  PAY_5: 0,
  PAY_6: 0,
  BILL_AMT1: 24000,
  BILL_AMT2: 22500,
  BILL_AMT3: 21000,
  BILL_AMT4: 19500,
  BILL_AMT5: 18000,
  BILL_AMT6: 16500,
  PAY_AMT1: 4000,
  PAY_AMT2: 3500,
  PAY_AMT3: 3500,
  PAY_AMT4: 3000,
  PAY_AMT5: 3000,
  PAY_AMT6: 3000,
};

export const SAMPLE_INPUT_PROFILES: {
  name: string;
  description: string;
  features: ApplicantFeatures;
}[] = [
  {
    name: 'Conservative Profile',
    description: 'High credit limit, zero delinquencies, steady bill repayment',
    features: {
      LIMIT_BAL: 250000,
      SEX: 2,
      EDUCATION: 1,
      MARRIAGE: 1,
      AGE: 38,
      PAY_0: -1,
      PAY_2: -1,
      PAY_3: -1,
      PAY_4: 0,
      PAY_5: 0,
      PAY_6: 0,
      BILL_AMT1: 12000,
      BILL_AMT2: 10500,
      BILL_AMT3: 11200,
      BILL_AMT4: 9800,
      BILL_AMT5: 9400,
      BILL_AMT6: 8900,
      PAY_AMT1: 12000,
      PAY_AMT2: 10500,
      PAY_AMT3: 11200,
      PAY_AMT4: 5000,
      PAY_AMT5: 5000,
      PAY_AMT6: 5000,
    },
  },
  {
    name: 'Delinquent Input Profile',
    description: 'Lower limit, consecutive 2-month delays, minimal recent payments',
    features: {
      LIMIT_BAL: 20000,
      SEX: 1,
      EDUCATION: 3,
      MARRIAGE: 2,
      AGE: 24,
      PAY_0: 2,
      PAY_2: 2,
      PAY_3: 2,
      PAY_4: 0,
      PAY_5: 0,
      PAY_6: 0,
      BILL_AMT1: 19200,
      BILL_AMT2: 18900,
      BILL_AMT3: 18600,
      BILL_AMT4: 18100,
      BILL_AMT5: 17800,
      BILL_AMT6: 17200,
      PAY_AMT1: 0,
      PAY_AMT2: 0,
      PAY_AMT3: 500,
      PAY_AMT4: 500,
      PAY_AMT5: 500,
      PAY_AMT6: 500,
    },
  },
];

const FEATURE_DESCRIPTIONS: Record<string, string> = {
  LIMIT_BAL: 'Credit Limit (Rs.)',
  SEX: 'Gender',
  EDUCATION: 'Education Level',
  MARRIAGE: 'Marital Status',
  AGE: 'Applicant Age',
  PAY_0: 'Repayment Status (Sep)',
  PAY_2: 'Repayment Status (Aug)',
  PAY_3: 'Repayment Status (Jul)',
  PAY_4: 'Repayment Status (Jun)',
  PAY_5: 'Repayment Status (May)',
  PAY_6: 'Repayment Status (Apr)',
  BILL_AMT1: 'Bill Statement (Sep, Rs.)',
  BILL_AMT2: 'Bill Statement (Aug, Rs.)',
  BILL_AMT3: 'Bill Statement (Jul, Rs.)',
  BILL_AMT4: 'Bill Statement (Jun, Rs.)',
  BILL_AMT5: 'Bill Statement (May, Rs.)',
  BILL_AMT6: 'Bill Statement (Apr, Rs.)',
  PAY_AMT1: 'Previous Payment (Sep, Rs.)',
  PAY_AMT2: 'Previous Payment (Aug, Rs.)',
  PAY_AMT3: 'Previous Payment (Jul, Rs.)',
  PAY_AMT4: 'Previous Payment (Jun, Rs.)',
  PAY_AMT5: 'Previous Payment (May, Rs.)',
  PAY_AMT6: 'Previous Payment (Apr, Rs.)',
};

export function formatShapFeatureName(rawFeature: string): {
  code: string;
  label: string;
} {
  const cleaned = rawFeature
    .replace(/^numeric__/, '')
    .replace(/^categorical__/, '');

  if (FEATURE_DESCRIPTIONS[cleaned]) {
    return {
      code: cleaned,
      label: `${cleaned} (${FEATURE_DESCRIPTIONS[cleaned]})`,
    };
  }

  // Handle one-hot encoded categorical features like SEX_1, EDUCATION_2, MARRIAGE_1
  const match = cleaned.match(/^(SEX|EDUCATION|MARRIAGE)_(\d+)$/);
  if (match) {
    const [, field, valStr] = match;
    const val = Number(valStr);
    let valueLabel = valStr;
    if (field === 'SEX') {
      valueLabel = val === 1 ? 'Male' : val === 2 ? 'Female' : valStr;
    } else if (field === 'EDUCATION') {
      const map: Record<number, string> = {
        1: 'Graduate School',
        2: 'University',
        3: 'High School',
        4: 'Others',
      };
      valueLabel = map[val] ?? `Category ${val}`;
    } else if (field === 'MARRIAGE') {
      const map: Record<number, string> = {
        1: 'Married',
        2: 'Single',
        3: 'Others',
      };
      valueLabel = map[val] ?? `Category ${val}`;
    }
    return {
      code: cleaned,
      label: `${field}: ${valueLabel}`,
    };
  }

  return { code: cleaned, label: cleaned };
}

export function extractApplicantPayload(
  source: Partial<Record<keyof ApplicantFeatures, unknown>>
): ApplicantFeatures {
  return {
    LIMIT_BAL: Number(source.LIMIT_BAL),
    SEX: Math.trunc(Number(source.SEX)),
    EDUCATION: Math.trunc(Number(source.EDUCATION)),
    MARRIAGE: Math.trunc(Number(source.MARRIAGE)),
    AGE: Math.trunc(Number(source.AGE)),
    PAY_0: Math.trunc(Number(source.PAY_0)),
    PAY_2: Math.trunc(Number(source.PAY_2)),
    PAY_3: Math.trunc(Number(source.PAY_3)),
    PAY_4: Math.trunc(Number(source.PAY_4)),
    PAY_5: Math.trunc(Number(source.PAY_5)),
    PAY_6: Math.trunc(Number(source.PAY_6)),
    BILL_AMT1: Number(source.BILL_AMT1),
    BILL_AMT2: Number(source.BILL_AMT2),
    BILL_AMT3: Number(source.BILL_AMT3),
    BILL_AMT4: Number(source.BILL_AMT4),
    BILL_AMT5: Number(source.BILL_AMT5),
    BILL_AMT6: Number(source.BILL_AMT6),
    PAY_AMT1: Number(source.PAY_AMT1),
    PAY_AMT2: Number(source.PAY_AMT2),
    PAY_AMT3: Number(source.PAY_AMT3),
    PAY_AMT4: Number(source.PAY_AMT4),
    PAY_AMT5: Number(source.PAY_AMT5),
    PAY_AMT6: Number(source.PAY_AMT6),
  };
}
