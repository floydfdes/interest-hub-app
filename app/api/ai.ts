import { request } from "./client";

export interface AiModerationInput {
    content: string;
    context?: "post" | "comment" | "profile" | "message";
}

export interface AiModerationResponse {
    needsReview?: boolean;
    riskLevel?: "low" | "medium" | "high";
    reasons?: string[];
    explanation?: string;
    suggestedAction?: "allow" | "needs_review" | "hide";
}

export interface AiSuggestPostInput {
    title?: string;
    content: string;
    imageDescription?: string;
}

export interface AiSuggestPostResponse {
    title?: string;
    category?: string;
    tags?: string[];
    caption?: string;
}

export interface AiImprovePostInput {
    title?: string;
    content: string;
    tone?: "casual" | "friendly" | "professional" | "short";
}

export interface AiImprovePostResponse {
    title?: string;
    content?: string;
    tags?: string[];
    notes?: string[];
}

export interface AiReportSummaryInput {
    targetType: "post" | "comment" | "user";
    content?: string;
    reason: string;
    details?: string;
}

export interface AiReportSummaryResponse {
    summary?: string;
    riskLevel?: "low" | "medium" | "high";
    policyConcerns?: string[];
    recommendedAction?: string;
    rationale?: string;
}

export interface AiSearchQueryResponse {
    rewrittenQuery?: string;
    concepts?: string[];
    tags?: string[];
    categories?: string[];
}

export const moderateContentWithAi = (data: AiModerationInput) =>
    request<AiModerationResponse>("POST", "/ai/moderate-content", { body: { ...data } });

export const suggestPostWithAi = (data: AiSuggestPostInput) =>
    request<AiSuggestPostResponse>("POST", "/ai/suggest-post", { body: { ...data } });

export const improvePostWithAi = (data: AiImprovePostInput) =>
    request<AiImprovePostResponse>("POST", "/ai/improve-post", { body: { ...data } });

export const summarizeReportWithAi = (data: AiReportSummaryInput) =>
    request<AiReportSummaryResponse>("POST", "/ai/report-summary", { body: { ...data } });

export const expandSearchQueryWithAi = (query: string) =>
    request<AiSearchQueryResponse>("POST", "/ai/search-query", { body: { query } });
