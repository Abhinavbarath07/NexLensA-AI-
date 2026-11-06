import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { summariseArticle, type ArticleSummaryResult } from "@/lib/article-summary";

export function ArticleSummaryButton() {
  const summarize = useServerFn(summariseArticle);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ArticleSummaryResult | null>(null);
  const [copied, setCopied] = useState(false);

  const resetState = () => {
    setUrl("");
    setError("");
    setResult(null);
    setCopied(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetState();
    }
  };

  const handleSubmit = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Please paste a valid article URL.");
      return;
    }

    try {
      new URL(trimmed);
    } catch {
      setError("Please enter a valid article URL.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await summarize({ data: { url: trimmed } });
      setResult(response);
      setCopied(false);
    } catch (summariseError) {
      const message =
        summariseError instanceof Error
          ? summariseError.message
          : "The article could not be summarized.";
      setError(message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = `${result.headline}\n\nSource: ${result.source}\n\n${result.summary
      .map((point) => `• ${point}`)
      .join("\n\n")}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Summary copied to clipboard.");
    } catch {
      toast.error("Clipboard access was blocked. Please copy the summary manually.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_30px_rgba(15,23,42,0.22)] transition-all hover:-translate-y-0.5 hover:bg-primary/90 sm:px-5"
        >
          <Sparkles className="size-4 shrink-0" />
          <span className="whitespace-nowrap">Summarise Article</span>
        </button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Summarise Article
          </DialogTitle>
          <DialogDescription>
            Paste a news article URL and get a short summary of the main points.
          </DialogDescription>
        </DialogHeader>

        {!result ? (
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="summary-url">Paste Article URL</Label>
              <Input
                id="summary-url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com/article"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleSubmit();
                  }
                }}
              />
            </div>

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button type="button" onClick={handleSubmit} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Summarising...
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Summarise
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Headline
              </p>
              <h3 className="mt-2 text-lg font-semibold leading-snug text-foreground">
                {result.headline}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Source: {result.source}</p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Summary
              </p>
              <ul className="space-y-3 text-sm leading-6 text-foreground">
                {result.summary.map((point, index) => (
                  <li key={`${result.headline}-${index}`} className="flex gap-2">
                    <span className="mt-2 size-1.5 rounded-full bg-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleCopy}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy Summary"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  resetState();
                  setOpen(false);
                }}
              >
                <X className="size-4" />
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
