import type { AdapterContext, AdapterMeta } from "../adapterModule.js";
import {
  fetchTheJobsApiJobs,
  theJobsApiConfigured,
} from "../adapters/the_jobs_api.js";

export const meta: AdapterMeta = {
  id: "the_jobs_api",
  version: "1.0.0",
  platforms: ["the_jobs_api"],
  envKeys: [
    "THEJOBSAPI_KEY",
    "THEJOBSAPI_COUNTRY",
    "THEJOBSAPI_STATE",
    "THEJOBSAPI_PROVINCE",
    "THEJOBSAPI_REGION",
    "THEJOBSAPI_CITY",
    "THEJOBSAPI_SOURCE",
    "THEJOBSAPI_EMPLOYMENT_TYPE",
    "THEJOBSAPI_REMOTE_ONLY",
    "THEJOBSAPI_HAS_SALARY",
    "THEJOBSAPI_WINDOW",
    "THEJOBSAPI_LIMIT",
    "THEJOBSAPI_IN_DIGEST",
  ],
};

export function configured(): boolean {
  return theJobsApiConfigured();
}

export async function fetchJobs(
  _ctx: AdapterContext,
  opts?: Record<string, unknown>,
) {
  return fetchTheJobsApiJobs({
    keywords: Array.isArray(opts?.keywords)
      ? opts.keywords.filter(
          (value): value is string => typeof value === "string",
        )
      : undefined,
  });
}
