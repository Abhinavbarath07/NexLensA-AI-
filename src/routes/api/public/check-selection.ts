import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { splitIndependentClaims } from "@/lib/selection-verification";
import { runVerification } from "@/lib/verify.server";

const Body = z.object({
  text: z.string().min(1).max(12000),
  pageTitle: z.string().max(2000).default(""),
  pageUrl: z.string().url().max(5000).default(""),
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const Route = createFileRoute("/api/public/check-selection")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        let parsed: z.infer<typeof Body>;
        try {
          parsed = Body.parse(await request.json());
        } catch {
          return Response.json(
            { error: "Invalid selection request" },
            { status: 400, headers: CORS },
          );
        }

        const claims = splitIndependentClaims(parsed.text);
        if (!claims.length) {
          return Response.json(
            { error: "The selected text does not contain a clear factual claim." },
            { status: 422, headers: CORS },
          );
        }

        try {
          const results = await Promise.all(
            claims.map((claim) =>
              runVerification(claim, undefined, `${parsed.pageTitle} ${parsed.pageUrl}`),
            ),
          );

          return Response.json(
            {
              pageTitle: parsed.pageTitle,
              pageUrl: parsed.pageUrl,
              claimCount: results.length,
              claims: results.map((result, index) => ({
                id: `claim-${index + 1}`,
                text: claims[index],
                context: result.claimContext,
                ...result,
              })),
            },
            { headers: CORS },
          );
        } catch (error) {
          return Response.json(
            {
              error:
                error instanceof Error
                  ? `Verification failed: ${error.message}`
                  : "Verification failed. Please try again.",
            },
            { status: 502, headers: CORS },
          );
        }
      },
    },
  },
});
