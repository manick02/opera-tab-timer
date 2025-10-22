let activeTabId = null;
let startTime = null;
const timePerTab = {};
const timePerDomain = {};
let currentDate = new Date().toDateString(); // Track current day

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

// Helper function to get formatted date string
function getDateString(date = new Date()) {
  return date.toDateString();
}

// Function to calculate daily totals
function calculateDailyTotals() {
  const tabTotal = Object.values(timePerTab).reduce((sum, time) => sum + time, 0);
  const domainTotals = { ...timePerDomain };
  const domainTotal = Object.values(timePerDomain).reduce((sum, time) => sum + time, 0);
  
  return {
    date: currentDate,
    totalTime: tabTotal,
    domainTotals: domainTotals,
    tabCount: Object.keys(timePerTab).length,
    domainCount: Object.keys(timePerDomain).length
  };
}

// Function to save daily summary and reset counters
async function performDailyRollover() {
  try {
    // Calculate summary for the day that's ending
    const dailySummary = calculateDailyTotals();
    
    // Get existing daily summaries
    const result = await chrome.storage.local.get(['dailySummaries']);
    const dailySummaries = result.dailySummaries || {};
    
    // Save the summary for the previous day
    dailySummaries[currentDate] = dailySummary;
    
    // Keep only last 30 days of history
    const dates = Object.keys(dailySummaries);
    if (dates.length > 30) {
      dates.sort((a, b) => new Date(a) - new Date(b));
      const oldestDates = dates.slice(0, dates.length - 30);
      oldestDates.forEach(date => delete dailySummaries[date]);
    }
    
    // Save to storage
    await chrome.storage.local.set({ dailySummaries });
    
    // Reset current day counters
    Object.keys(timePerTab).forEach(key => delete timePerTab[key]);
    Object.keys(timePerDomain).forEach(key => delete timePerDomain[key]);
    
    // Update current date
    currentDate = getDateString();
    
    console.log('Daily rollover completed for:', dailySummary.date);
  } catch (error) {
    console.error('Error during daily rollover:', error);
  }
}

// Function to check if we need to perform rollover
function checkForRollover() {
  const today = getDateString();
  if (today !== currentDate) {
    performDailyRollover();
  }
}

async function updateActiveTab(activeInfo) {
  // Check for daily rollover
  checkForRollover();
  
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

// Initialize extension - check for missed rollovers
chrome.runtime.onStartup.addListener(() => {
  checkForRollover();
});

chrome.runtime.onInstalled.addListener(() => {
  checkForRollover();
});

// Save data every 5 seconds and check for rollover every minute
setInterval(() => {
  chrome.storage.local.set({ timePerTab, timePerDomain, currentDate });
}, 5000);

// Check for rollover every hour (in case the user keeps browser open past midnight)
setInterval(checkForRollover, 60 * 60 * 1000);

