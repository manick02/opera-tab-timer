let activeTabId = null;
let startTime = null;
const timePerTab = {};
const timePerDomain = {};

// Helper function to extract domain from URL
function extractDomain(url) {
  try {
    const hostname = new URL(url).hostname;
    // Remove 'www.' prefix for consistency
    return hostname.replace(/^www\./, '');
  } catch (e) {
    // Handle invalid URLs or special pages like chrome://
    return url.split('://')[0] || 'unknown';
  }
}

async function updateActiveTab(activeInfo) {
  const now = Date.now();
  
  // Save time for previous tab and domain
  if (activeTabId && startTime) {
    const duration = now - startTime;
    timePerTab[activeTabId] = (timePerTab[activeTabId] || 0) + duration;
    
    // Get the previous tab's URL to track domain time
    try {
      const previousTab = await chrome.tabs.get(activeTabId);
      if (previousTab && previousTab.url) {
        const domain = extractDomain(previousTab.url);
        timePerDomain[domain] = (timePerDomain[domain] || 0) + duration;
      }
    } catch (e) {
      // Previous tab might have been closed
    }
  }
  
  activeTabId = activeInfo.tabId;
  startTime = now;
}

chrome.tabs.onActivated.addListener(updateActiveTab);
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  const now = Date.now();
  
  // Save time for current tab and domain before losing focus
  if (windowId === chrome.windows.WINDOW_ID_NONE && activeTabId && startTime) {
    const duration = now - startTime;
    timePerTab[activeTabId] = (timePerTab[activeTabId] || 0) + duration;
    
    try {
      const currentTab = await chrome.tabs.get(activeTabId);
      if (currentTab && currentTab.url) {
        const domain = extractDomain(currentTab.url);
        timePerDomain[domain] = (timePerDomain[domain] || 0) + duration;
      }
    } catch (e) {
      // Tab might have been closed
    }
  }
  
  startTime = activeTabId && windowId !== chrome.windows.WINDOW_ID_NONE ? now : null;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  delete timePerTab[tabId];
});

setInterval(() => {
  chrome.storage.local.set({ timePerTab, timePerDomain });
}, 5000);

