import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Article, VerificationResult } from "./types";

export type { Article, EvidenceItem, VerificationResult, Verdict } from "./types";

const Input = z.object({
  text: z.string().min(1).max(6000),
  hints: z.string().max(5000).optional().default(""),
  forceFresh: z.boolean().optional(),
});

export const verifyClaim = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }): Promise<VerificationResult> => {
    const apiKey = process.env["LOVABLE_API_KEY"]?.trim();
    const { runVerification } = await import("./verify.server");
    return runVerification(data.text, apiKey || undefined, data.hints || undefined);
  });

const LatestInput = z.object({ topic: z.string().default("general") });

export const latestNews = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => LatestInput.parse(data ?? {}))
  .handler(async ({ data }): Promise<Article[]> => {
    const { getLatest } = await import("./verify.server");
    return getLatest(data.topic);
  });
