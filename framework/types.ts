export interface ModuleConfig {
  name:         string;
  menuSelector: string;
}

export interface ApiResult {
  module:    string;
  dashboard: string;
  tab:       string;
  endpoint:  string;
  method:    string;
  status:    number;
  apiKey?:       string;
  /** Primary numeric count from response body (first extracted value) */
  count?:        number;
  /**
   * Human-readable label(s) for what was captured.
   * Single value  → "patientCount"
   * Multiple flat → "sent=61, expected=74, interim=0"
   */
  capturedKeys?: string;
  category:  "PASSED" | "FAILED" | "NO_DATA";
  preview:   string;
  errorMessage?: string;
}