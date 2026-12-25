import type { Job } from "../types.js";
export declare function theJobsApiConfigured(): boolean;
export declare function fetchTheJobsApiJobs(opts?: {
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
}): Promise<{
    jobs: Job[];
    error?: string;
    totalCount?: number;
}>;
