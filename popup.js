// Helper function to extract domain from URL (same as background.js)
function extractDomain(url) {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, '');
  } catch (e) {
    return url.split('://')[0] || 'unknown';
  }
}

// Helper function to format time in a readable way
function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  const domain = extractDomain(tab.url);
  
  // Display current domain
  document.getElementById("currentDomain").textContent = domain;
  
  chrome.storage.local.get(["timePerTab", "timePerDomain"], (data) => {
    // Display tab time
    const tabTime = data.timePerTab?.[tab.id] || 0;
    document.getElementById("tabTime").textContent = formatTime(tabTime);
    
    // Display domain time
    const domainTime = data.timePerDomain?.[domain] || 0;
    document.getElementById("domainTime").textContent = formatTime(domainTime);
  });
});
