import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({ text: z.string().min(3).max(6000) });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const Route = createFileRoute("/api/public/check")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) {
          return Response.json({ error: "AI is not configured" }, { status: 500, headers: CORS });
        }
        let parsed: { text: string };
        try {
          parsed = Body.parse(await request.json());
        } catch {
          return Response.json({ error: "Invalid request" }, { status: 400, headers: CORS });
        }

        try {
          const { runVerification } = await import("@/lib/verify.server");
          const result = await runVerification(parsed.text, apiKey);
          return Response.json(result, { headers: CORS });
        } catch {
          return Response.json(
            { error: "Verification failed. Please try again." },
            { status: 502, headers: CORS },
          );
        }
      },
    },
  },
});
