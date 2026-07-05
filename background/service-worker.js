/*
 * Background service worker.
 * MVP: kurulum sırasında varsayılan global ayarları yaz.
 * İleride: cross-tab senkron, badge güncellemesi, offscreen indirme vs. buraya gelir.
 */
const DEFAULT_SETTINGS = {
  uiLang: "tr",
  darkMode: true,
  defaultStyle: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    fontSize: 22,
    fontWeight: 600,
    color: "#ffffff",
    background: "rgba(0,0,0,0.72)",
    outline: "0 0 4px rgba(0,0,0,0.9)",
    paddingX: 12,
    paddingY: 6,
    align: "center",
    x: 50,
    y: 85,
    maxWidth: 80
  }
};

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get("settings");
  if (!existing || !existing.settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});
