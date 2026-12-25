import { jobId } from "../store.js";
import type { Job } from "../types.js";

const SEARCH_URL = "https://api.thejobsapi.com/v1/jobs";
const MAX_RESULTS = 25;
const MAX_REQUESTS = 5;

type TheJobsApiRow = {
  id?: string | number;
  title?: string;
  organization?: string;
  url?: string;
  apply_url?: string | null;
  source?: string;
  status?: string;
  posted_at?: string | null;
  first_seen_at?: string | null;
  locations?: Array<{
    label?: string;
    city?: string;
    province?: string;
    state?: string;
    region?: string;
    country?: string;
  }>;
  remote?: boolean;
  work_arrangement?: string;
  employment_types?: string[];
  salary?: {
    min?: number;
    max?: number;
    currency?: string;
    period?: string;
  } | null;
  description_text?: string;
};

type TheJobsApiResponse = {
  jobs?: TheJobsApiRow[];
  next_cursor?: string | null;
};

function envList(name: string): string[] | undefined {
  const values = process.env[name]
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return values?.length ? values : undefined;
}

export function theJobsApiConfigured(): boolean {
  return Boolean(process.env.THEJOBSAPI_KEY?.trim());
}

export async function fetchTheJobsApiJobs(opts?: {
  keywords?: string[];
  query?: string;
  country?: string;
  state?: string[];
  province?: string[];
  region?: string[];
  city?: string;
  source?: string[];
  employmentType?: string[];
  remote?: boolean;
  hasSalary?: boolean;
  window?: string;
  limit?: number;
}): Promise<{ jobs: Job[]; error?: string; totalCount?: number }> {
  const key = process.env.THEJOBSAPI_KEY?.trim();
  if (!key) return { jobs: [], error: "THEJOBSAPI_KEY missing (optional)" };

  const query =
    opts?.query?.trim() ||
    opts?.keywords?.map((word) => word.trim()).filter(Boolean).join(" OR ");
  const requestedLimit = Number(opts?.limit ?? process.env.THEJOBSAPI_LIMIT ?? MAX_RESULTS);
  const resultLimit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(MAX_RESULTS, Math.floor(requestedLimit)))
    : MAX_RESULTS;
  const country = (opts?.country || process.env.THEJOBSAPI_COUNTRY || "US")
    .trim()
    .toUpperCase();
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  params.set("country", country);
  params.set("description", "text");
  params.set("limit", String(resultLimit));

  const state = opts?.state || envList("THEJOBSAPI_STATE");
  const province = opts?.province || envList("THEJOBSAPI_PROVINCE");
  const region = opts?.region || envList("THEJOBSAPI_REGION");
  const source = opts?.source || envList("THEJOBSAPI_SOURCE");
  const employmentType = opts?.employmentType || envList("THEJOBSAPI_EMPLOYMENT_TYPE");
  for (const [name, values] of [
    ["state", state],
    ["province", province],
    ["region", region],
    ["source", source],
    ["employment_type", employmentType],
  ] as const) {
    if (values?.length) params.set(name, values.join(","));
  }
  const city = opts?.city?.trim() || process.env.THEJOBSAPI_CITY?.trim();
  if (city) params.set("city", city);
  const remote =
    opts?.remote ??
    (process.env.THEJOBSAPI_REMOTE_ONLY === "1" ? true : undefined);
  if (remote !== undefined) params.set("remote", String(remote));
  const hasSalary =
    opts?.hasSalary ??
    (process.env.THEJOBSAPI_HAS_SALARY === "1" ? true : undefined);
  if (hasSalary !== undefined) params.set("has_salary", String(hasSalary));
  const window = opts?.window?.trim() || process.env.THEJOBSAPI_WINDOW?.trim();
  if (window) params.set("window", window);

  const jobs: Job[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  let error: string | undefined;
  for (
    let request = 0;
    request < MAX_REQUESTS && jobs.length < resultLimit;
    request += 1
  ) {
    const pageParams = new URLSearchParams(params);
    pageParams.set("limit", String(Math.min(resultLimit - jobs.length, 1000)));
    if (cursor) pageParams.set("cursor", cursor);
    else pageParams.delete("cursor");

    let response: Response;
    try {
      response = await fetch(`${SEARCH_URL}?${pageParams}`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(15_000),
      });
    } catch (cause) {
      error = `The Jobs API request failed: ${cause instanceof Error ? cause.message : String(cause)}`;
      break;
    }
    if (!response.ok) {
      let detail = "";
      try {
        const body = (await response.json()) as { detail?: string; title?: string; error?: string };
        detail = body.detail || body.title || body.error || "";
      } catch {
        detail = "";
      }
      error = `The Jobs API HTTP ${response.status}${detail ? `: ${detail}` : ""}`;
      break;
    }

    let data: TheJobsApiResponse;
    try {
      data = (await response.json()) as TheJobsApiResponse;
    } catch {
      error = "The Jobs API returned invalid JSON";
      break;
    }
    if (!Array.isArray(data.jobs)) {
      error = "The Jobs API response is missing the jobs array";
      break;
    }

    for (const row of data.jobs) {
      const link = row.url?.trim();
      if (!row.title?.trim() || !link || row.status === "expired") continue;
      const id = String(row.id ?? link);
      if (seen.has(id)) continue;
      seen.add(id);
      const salary = row.salary;
      const budget = salary
        ? `${salary.min ?? "?"}${salary.max !== undefined ? `–${salary.max}` : ""} ${salary.currency || ""}${salary.period ? `/${salary.period.toLowerCase()}` : ""}`.trim()
        : undefined;
      const timestamp = row.posted_at || row.first_seen_at;
      jobs.push({
        id: jobId("the_jobs_api", id),
        platform: "the_jobs_api",
        kind: "job",
        title: `${row.title.trim()}${row.organization ? ` @ ${row.organization}` : ""}`,
        description: (row.description_text || "").replace(/\s+/g, " ").trim().slice(0, 4000),
        link,
        date:
          timestamp && !Number.isNaN(Date.parse(timestamp))
            ? new Date(timestamp).toISOString()
            : new Date().toISOString(),
        budget,
        fetchedAt: new Date().toISOString(),
        raw: {
          apply_url: row.apply_url || undefined,
          source: row.source,
          locations: row.locations,
          remote: row.remote,
          work_arrangement: row.work_arrangement,
          employment_types: row.employment_types,
        },
      });
      if (jobs.length >= resultLimit) break;
    }
    cursor = data.next_cursor || null;
    if (!cursor) break;
  }
  return { jobs, error };
}
