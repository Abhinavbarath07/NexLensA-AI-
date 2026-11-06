const $ = (id) => document.getElementById(id);
const DEFAULT_API = "http://localhost:3000";

let pageInfo = { title: "", url: "" };

const VERDICT_LABEL = {
  SUPPORTED: "🟢 SUPPORTED",
  CONTRADICTED: "🔴 WRONG",
  MISLEADING: "🟡 MISLEADING",
  UNVERIFIED: "⚪ UNVERIFIED",
};

function fmtDate(iso) {
  if (!iso) return "date not published";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function cardHtml(a, excerpt) {
  return `<div class="card">
    <h3>${a.title}</h3>
    <p class="meta">${a.source} · ${fmtDate(a.publishedAt)}</p>
    <p>${excerpt || a.summary || ""}</p>
    <a href="${a.url}" target="_blank" rel="noreferrer">Read Article →</a>
  </div>`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function sourceListHtml(evidence) {
  if (!evidence?.length) return "<p class='meta'>No evidence was returned.</p>";
  return `<ul class="source-list">${evidence
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.source)}</strong> · ${fmtDate(item.publishedAt)} · <a href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">${escapeHtml(item.title)}</a></li>`,
    )
    .join("")}</ul>`;
}

function relatedListHtml(items) {
  if (!items?.length) return "<p class='meta'>No genuinely related reports found.</p>";
  return `<ul class="related-list">${items
    .map(
      (item) =>
        `<li><a href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">${escapeHtml(item.title)}</a> · ${escapeHtml(item.source)}</li>`,
    )
    .join("")}</ul>`;
}

function renderSelectionResult(data) {
  $("selection-result").hidden = false;
  $("selection-summary").textContent =
    `${data.claimCount} fact claim${data.claimCount === 1 ? "" : "s"} checked from the selected text.`;
  $("selection-claims").innerHTML = data.claims
    .map(
      (claim) => `
        <article class="selection-claim">
          <h3>Exact claim</h3>
          <p>${escapeHtml(claim.text)}</p>
          <div class="verdict">${VERDICT_LABEL[claim.verdict] || claim.verdict}</div>
          <p><strong>Explanation:</strong> ${escapeHtml(claim.why)}</p>
          <p><strong>Date/historical context:</strong> ${escapeHtml(claim.claimContext || "Current reporting was used unless a historical period was supplied.")}</p>
          ${
            claim.verdict === "UNVERIFIED"
              ? ""
              : `
            <h3>Evidence</h3>
            ${sourceListHtml(claim.evidence)}
            <h3>Related articles</h3>
            ${relatedListHtml(claim.related)}
          `
          }
        </article>`,
    )
    .join("");
}

async function init() {
  const stored = await chrome.storage.local.get("apiBase");
  $("api").value = stored.apiBase || DEFAULT_API;
  $("api").addEventListener("change", () =>
    chrome.storage.local.set({ apiBase: $("api").value.trim().replace(/\/$/, "") }),
  );

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  pageInfo = { title: tab?.title || "", url: tab?.url || "" };
  $("page-title").textContent = pageInfo.title
    ? `Page: ${pageInfo.title}`
    : "Open a news article, then run a check.";

  const selectionData = await chrome.storage.session.get("nexLensSelection");
  const selectedText = selectionData.nexLensSelection?.selection || "";
  if (selectedText) {
    $("selection-mode").hidden = false;
    $("selected-claim").textContent = selectedText;
    $("selection-meta").textContent =
      `${pageInfo.title || "Article"} · ${pageInfo.url || "No page URL available"}`;
    await checkSelection(selectedText, pageInfo);
  }
}

async function checkSelection(text, pageData) {
  const base = $("api").value.trim() || DEFAULT_API;
  const trimmed = text.replace(/\s+/g, " ").trim();

  if (!trimmed) {
    $("selection-status").textContent =
      "No text is selected. Choose a factual statement and try again.";
    return;
  }

  $("selection-status").textContent =
    "Researching the selected claim and checking the correct date context…";
  $("check").disabled = true;

  try {
    const res = await fetch(`${base}/api/public/check-selection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: trimmed,
        pageTitle: pageData.title || "",
        pageUrl: pageData.url || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Selection check failed");

    renderSelectionResult(data);
    $("selection-status").textContent = "";
  } catch (error) {
    $("selection-status").textContent =
      `Could not verify the selection: ${error instanceof Error ? error.message : "Network or server error"}`;
  } finally {
    $("check").disabled = false;
  }
}

async function check() {
  const base = ($("api").value.trim() || DEFAULT_API).replace(/\/$/, "");
  const text = pageInfo.title ? `${pageInfo.title} ${pageInfo.url}` : pageInfo.url;
  if (!text) {
    $("status").textContent = "No article detected on this tab.";
    return;
  }

  $("check").disabled = true;
  $("status").textContent = "Searching recent reports from trusted news sources…";
  $("result").hidden = true;

  try {
    const res = await fetch(`${base}/api/public/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Check failed");

    $("verdict").textContent = VERDICT_LABEL[data.verdict] || data.verdict;
    $("why").textContent = data.why;
    if (data.whatActuallyHappened) {
      $("actually").textContent = data.whatActuallyHappened;
      $("actually-wrap").hidden = false;
    } else {
      $("actually-wrap").hidden = true;
    }
    $("evidence").innerHTML = data.evidence.length
      ? data.evidence.map((e) => cardHtml(e, e.excerpt)).join("")
      : "<p class='meta'>No clear recent evidence was found for this article.</p>";
    $("related").innerHTML = data.related.length
      ? data.related.map((a) => cardHtml(a)).join("")
      : "<p class='meta'>No related recent reports found.</p>";
    $("full-report").href = base;
    $("result").hidden = false;
    $("status").textContent = "";
  } catch (err) {
    $("status").textContent = `Could not complete the check: ${err.message}`;
  } finally {
    $("check").disabled = false;
  }
}

$("check").addEventListener("click", check);
init();
