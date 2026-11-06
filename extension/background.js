const MENU_ID = "fact-check-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Fact Check Selection with NexLensA AI",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;

  const selection = (info.selectionText ?? "").replace(/\s+/g, " ").trim();
  const pageUrl = info.pageUrl || tab?.url || "";
  const pageTitle = tab?.title || "";

  await chrome.storage.session.set({
    nexLensSelection: {
      selection,
      pageUrl,
      pageTitle,
      source: "context-menu",
      checkedAt: new Date().toISOString(),
    },
  });

  try {
    await chrome.action.openPopup();
  } catch {
    chrome.runtime.sendMessage({ type: "selection-ready" });
  }
});
