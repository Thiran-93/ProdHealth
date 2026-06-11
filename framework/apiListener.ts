// ============================================================
// apiListener.ts — Intercepts all tracked API calls
// Sets currentModule / currentDashboard / currentTab
// via setContext() called from navigator.ts
// ============================================================

import { Page } from "@playwright/test";
import { ApiResult } from "./types";

// ── Which API paths to track ───────────────────────────────
const TRACKED_API_REGEX =
  /(\/PSS\/|\/FRM\/|\/DQM\/|\/Sales\/|\/Operations\/|get-pss-data|get-patient-list|get-frm|get-dqm|-filter|execution)/i;

// ── What counts as an error in the response body ──────────
const ERROR_BODY_REGEX =
  /(ORA-\d+|oracle error|exception|stacktrace|sql error|execution error)/i;

// ── What counts as no data in the response body ───────────
const NO_DATA_BODY_REGEX =
  /(query not found|no data|no records|0 rows)/i;

// ── Internal state — updated by navigator via setContext() ─
let _currentModule    = "UNKNOWN";
let _currentDashboard = "UNKNOWN";
let _currentTab       = "—";

/**
 * Call this from navigator.ts whenever you move to a new
 * module, dashboard, or tab so every captured API is
 * correctly labelled in the report.
 */
export function setContext(opts: {
  module?:    string;
  dashboard?: string;
  tab?:       string;
}): void {
  if (opts.module    !== undefined) _currentModule    = opts.module;
  if (opts.dashboard !== undefined) _currentDashboard = opts.dashboard;
  if (opts.tab       !== undefined) _currentTab       = opts.tab;
}

// ── Count/value extraction ─────────────────────────────────
//
// Mimics the DevTools "Preview" tab: parse the JSON body and
// look for a single straightforward numeric value.
//
// Rules (applied in order):
//   1. Top-level bare number                  → capture it
//   2. Top-level array                         → capture .length as "count"
//   3. Object with exactly 1 numeric top-level key → capture it
//   4. Object where ALL top-level values are
//      finite numbers (flat record, ≤ 8 keys) → capture all
//   5. Anything more complex                   → skip
//
// Returns null when no simple value is found.
// ──────────────────────────────────────────────────────────

interface CapturedValue {
  key:   string;
  value: number;
}

function extractSimpleValues(body: unknown): CapturedValue[] | null {
  // 1. Bare number
  if (typeof body === "number" && isFinite(body)) {
    return [{ key: "_root_", value: body }];
  }

  // 2. Array → count
  if (Array.isArray(body)) {
    return [{ key: "count", value: body.length }];
  }

  // Must be a plain object from here
  if (typeof body !== "object" || body === null) return null;

  const obj    = body as Record<string, unknown>;
  const keys   = Object.keys(obj);
  if (keys.length === 0) return null;

  const numeric: CapturedValue[] = [];
  let   hasNested                 = false;

  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "number" && isFinite(v)) {
      numeric.push({ key: k, value: v });
    } else if (typeof v === "object" && v !== null) {
      hasNested = true;
    }
  }

  if (numeric.length === 0) return null;

  // 3. Exactly one numeric key — always capture regardless of nesting
  if (numeric.length === 1) return numeric;

  // 4. All flat numbers, small enough to be a "plain KPI record"
  if (!hasNested && numeric.length <= 8) return numeric;

  // 5. Too complex
  return null;
}

// ── Attach listener ────────────────────────────────────────

/**
 * Attach response listener to the page.
 * Call once after page is created, before navigation starts.
 * Pass the shared `results` array — every captured API is pushed into it.
 */
export function attachApiListener(page: Page, results: ApiResult[]): void {
  page.on("response", async (response) => {
    const url = response.url();

    // Skip non-tracked URLs
    if (!TRACKED_API_REGEX.test(url)) return;

    const status = response.status();
    const method = response.request().method();

    let apiKey:       string | undefined;
    let count:        number | undefined;
    let capturedKeys: string | undefined;
    let preview                   = "";
    let errorMessage: string | undefined;

    // ── Extract API key from request payload ─────────────
    try {
      const postData = response.request().postData();
      if (postData) {
        const parsed = JSON.parse(postData);
        apiKey = parsed.api_key ?? parsed.apiKey ?? parsed.token;
      }
    } catch {
      // Not JSON or no body — that's fine
    }

    // ── Extract response body and parse Preview values ───
    try {
      const raw = await response.text();
      // Keep preview ≤ 3000 chars to avoid Excel cell overflow
      preview = raw.length > 3000 ? raw.substring(0, 3000) + "…" : raw;

      if (status >= 200 && status < 300) {
        const trimmed = raw.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
          try {
            const parsed  = JSON.parse(raw);
            const simple  = extractSimpleValues(parsed);

            if (simple !== null && simple.length > 0) {
              // Use first numeric entry as the primary "count"
              count = simple[0].value;

              if (simple.length === 1) {
                capturedKeys = simple[0].key;
              } else {
                // Multiple flat values — join as "key=val, key=val"
                capturedKeys = simple.map(e => `${e.key}=${e.value}`).join(", ");
                // count stays as first value; store formatted string too
                count = simple[0].value;
              }
            } else {
              // Fallback: regex scan for any "someKey": <number> pattern
              // This catches non-standard shapes that still have a clear count field.
              const fallback = raw.match(
                /"(?:count|total|patientCount|recordCount|rowCount|size|length)"\s*:\s*(\d+)/i
              );
              if (fallback) count = Number(fallback[1]);
            }
          } catch {
            // Invalid JSON — leave count undefined
          }
        }
      }

      // Error message extraction
      if (ERROR_BODY_REGEX.test(preview)) {
        const errMatch = preview.match(/(ORA-\d+[^"]{0,200}|exception[^"]{0,200})/i);
        if (errMatch) errorMessage = errMatch[0].trim();
      }

    } catch {
      preview = `[Body unreadable — HTTP ${status}]`;
    }

    // ── Classify result ──────────────────────────────────
    let category: ApiResult["category"];
    if (status >= 400 || ERROR_BODY_REGEX.test(preview)) {
      category = "FAILED";
    } else if (NO_DATA_BODY_REGEX.test(preview) || count === 0) {
      category = "NO_DATA";
    } else {
      category = "PASSED";
    }

    // ── Build log entry ──────────────────────────────────
    let endpoint = url;
    try { endpoint = new URL(url).pathname; } catch {}

    const entry: ApiResult = {
      module:    _currentModule,
      dashboard: _currentDashboard,
      tab:       _currentTab,
      endpoint,
      method,
      status,
      apiKey,
      count,
      capturedKeys,
      category,
      preview,
      errorMessage,
    };

    results.push(entry);

    // ── Console output ───────────────────────────────────
    const countPart = capturedKeys
      ? ` | ${capturedKeys}`
      : count !== undefined
        ? ` | count: ${count}`
        : "";
    console.log(
      `  📡 [${category}] ${method} ${endpoint}` +
      ` — HTTP ${status}` +
      (apiKey ? ` | key: ${apiKey}` : "") +
      countPart
    );
  });
}