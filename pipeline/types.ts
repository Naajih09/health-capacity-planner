export interface CountryRow {
  country_id: number; country_name: string; iso3: string; who_region: string;
  income_group: string; is_eu_member: boolean; healthcare_model: string;
}
export interface DateRow {
  date_id: number; year: number; quarter: number; year_quarter: string; pandemic_phase: string;
}
export interface SystemRow {
  system_id: number; country_id: number; system_code: string; area_type: string;
  population_thousands: number; hospitals_count: number;
}
export interface PerfRow {
  perf_id: number; system_id: number; country_id: number; date_id: number;
  beds_per_1000: number; icu_occupancy_pct: number; ed_4hr_pct: number;
  elective_wait_weeks: number; avg_length_of_stay_days: number;
  health_spend_per_capita_usd: number; cardiovascular_prevalence_pct: number;
  diabetes_prevalence_pct: number; cancer_incidence_per_100k: number;
  respiratory_illness_pct: number; excess_mortality_per_100k: number;
}
export interface WorkRow {
  workforce_id: number; system_id: number; country_id: number; date_id: number;
  survey_year: number; doctors_per_1000: number; nurses_per_1000: number;
  vacancy_rate_pct: number; burnout_index: number;
}
