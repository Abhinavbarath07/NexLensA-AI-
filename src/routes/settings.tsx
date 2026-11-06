import { createFileRoute } from "@tanstack/react-router";
import { Download, Moon, Sun } from "lucide-react";
import { toast } from "sonner";

import { clearHistory } from "@/lib/history";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — NexLensA AI" },
      {
        name: "description",
        content:
          "Switch between light and dark reading modes, clear your saved checks and install the NexLensA AI browser extension.",
      },
      { property: "og:title", content: "Settings — NexLensA AI" },
      {
        property: "og:description",
        content: "Reading mode, saved history and the browser extension.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const downloadExtension = () => {
    fetch("/truthcheck-extension.zip")
      .then((res) => {
        if (!res.ok) throw new Error("Download failed");
        return res.blob();
      })
      .then((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "nexlensa-ai-fact-check.zip";
        a.click();
        URL.revokeObjectURL(a.href);
      })
      .catch(() => toast.error("The extension file could not be downloaded."));
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Settings</h1>

      <section className="paper-panel mt-6 rounded-sm p-5">
        <h2 className="font-display text-xl">Reading mode</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your choice is remembered on this device.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 font-sans text-sm ${
              theme === "light" ? "border-accent bg-accent text-accent-foreground" : "border-border"
            }`}
          >
            <Sun className="size-4" /> Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 font-sans text-sm ${
              theme === "dark" ? "border-accent bg-accent text-accent-foreground" : "border-border"
            }`}
          >
            <Moon className="size-4" /> Dark
          </button>
        </div>
      </section>

      <section className="paper-panel mt-5 rounded-sm p-5">
        <h2 className="font-display text-xl">Saved checks</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your verification history is stored on this device.
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Clear all saved verification history on this device?")) {
              clearHistory();
              toast.success("History cleared.");
            }
          }}
          className="mt-3 rounded-sm border border-border px-4 py-2 font-sans text-sm hover:bg-muted"
        >
          Clear history
        </button>
      </section>

      <section className="paper-panel mt-5 rounded-sm p-5">
        <h2 className="font-display text-xl">Browser extension (optional)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check the article you are reading in Chrome or Edge without leaving the page. The
          extension never changes or labels the website you are visiting.
        </p>
        <button
          type="button"
          onClick={downloadExtension}
          className="mt-3 inline-flex items-center gap-2 rounded-sm bg-accent px-4 py-2 font-sans text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          <Download className="size-4" /> Download extension
        </button>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Unzip the downloaded file.</li>
          <li>
            Open <span className="font-sans">chrome://extensions</span> in Chrome or Edge.
          </li>
          <li>Turn on Developer mode (top right).</li>
          <li>Click “Load unpacked” and select the unzipped folder.</li>
          <li>Open any news article and click the NexLensA AI icon.</li>
        </ol>
      </section>
    </div>
  );
}
