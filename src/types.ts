// Shape of public/data/data.json, written by pipeline/build-data.ts.
export interface Data {
  meta: {
    synthetic: boolean; generated_at: string; source_perf_file: string;
    validation: { passed: boolean; checks: number };
    strain_period: string; baseline_phase: string; scenario_period: string;
    workforce_flag_thresholds: { vacancy_p75: number; burnout_p75: number };
  };
  countries: { country: string; who_region: string; income_group: string;
    healthcare_model: string; is_eu_member: boolean }[];
  strain_country_quarter: { country: string; year_quarter: string; strain: number }[];
  recovery: { country: string; baseline_wait: number; current_wait: number; gap: number;
    sd_baseline: number; status: "recovered" | "not recovered" }[];
  priority: { rank: number; country: string; strain: number; strain_rank: number;
    gap_rank: number; score: number }[];
  scenarios: { system_code: string; country: string; beds_total: number; occupied_proxy: number;
    freed_5: number; freed_10: number; freed_15: number; freed_10_per_1000_pop: number }[];
  workforce: { system_code: string; country: string; survey_year: number;
    vacancy_rate_pct: number; burnout_index: number; flag: boolean }[];
  efficiency: { country: string; year: number; wait: number; expected: number; residual: number }[];
  headline: Record<string, number>;
}