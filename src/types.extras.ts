// Shape of public/data/extras.json, written by pipeline/extras.ts.
export interface Extras {
  meta: { synthetic: boolean; generated_at: string };
  years: number[];
  disease: {
    regions: string[];
    data: Record<string, { cvd: number[]; diabetes: number[]; cancer: number[] }>;
    network_change_2018_2024: { cvd: number; diabetes: number };
  };
  efficiency: { n: number; n_holdout: number; r2: number; rmse: number; mae: number; holdout_mae: number; holdout_rmse: number; note: string };
  sensitivity: { equal_50_50: string[]; strain_led_70_30: string[]; gap_led_30_70: string[] };
  scenario: { beds_freed_per_1000_top10: number; cut_pct: number };
}