let activeTabId = null;
let startTime = null;
const timePerTab = {};

async function updateActiveTab(activeInfo) {
  const now = Date.now();
  if (activeTabId && startTime) {
    const duration = now - startTime;
    timePerTab[activeTabId] = (timePerTab[activeTabId] || 0) + duration;
  }
  activeTabId = activeInfo.tabId;
  startTime = now;
}

chrome.tabs.onActivated.addListener(updateActiveTab);
chrome.windows.onFocusChanged.addListener(() => {
  startTime = activeTabId ? Date.now() : null;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  delete timePerTab[tabId];
});

setInterval(() => {
  chrome.storage.local.set({ timePerTab });
}, 5000);

