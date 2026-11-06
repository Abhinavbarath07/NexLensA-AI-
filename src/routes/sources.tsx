import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { SOURCES, SOURCE_GROUPS, TOPIC_LABELS } from "@/lib/sources";

export const Route = createFileRoute("/sources")({
  head: () => ({
    meta: [
      { title: "Trusted Sources — NexLensA AI" },
      {
        name: "description",
        content:
          "The Indian, Tamil, cricket and business news organisations NexLensA AI reads recent published reports from.",
      },
      { property: "og:title", content: "Trusted Sources — NexLensA AI" },
      {
        property: "og:description",
        content: "The news organisations NexLensA AI uses as evidence providers.",
      },
    ],
  }),
  component: SourcesPage,
});

function SourcesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Trusted Sources</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        NexLensA AI reads the recently published reports of these news organisations through their
        official feeds and uses them as evidence providers. A source appearing here does not mean
        every individual article is automatically correct — that is why a check compares several
        independent reports before showing a verdict, and always shows you the article and its
        publication date so you can read it yourself.
      </p>

      {SOURCE_GROUPS.map((group) => {
        const list = SOURCES.filter((s) => s.group === group);
        if (!list.length) return null;
        return (
          <section key={group} className="rule-top mt-8 pt-5">
            <h2 className="font-display text-2xl">{group}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {list.map((s) => (
                <article key={s.id} className="paper-panel rounded-sm p-4">
                  <h3 className="font-display text-lg">{s.name}</h3>
                  <p className="mt-1 font-sans text-xs text-muted-foreground">
                    {s.topics.map((t) => TOPIC_LABELS[t]).join(" · ")}
                  </p>
                  <a
                    href={s.site}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-2 inline-flex items-center gap-1 font-sans text-sm text-accent hover:underline"
                  >
                    Visit website <ExternalLink className="size-3.5" />
                  </a>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
