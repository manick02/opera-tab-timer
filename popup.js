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

// Function to calculate today's totals
function calculateTodayTotals(timePerTab, timePerDomain) {
  const totalTime = Object.values(timePerTab).reduce((sum, time) => sum + time, 0);
  const domainCount = Object.keys(timePerDomain).length;
  const tabCount = Object.keys(timePerTab).length;
  
  return { totalTime, domainCount, tabCount };
}

// Function to display daily history
function displayHistory(dailySummaries) {
  const historyList = document.getElementById('historyList');
  const dates = Object.keys(dailySummaries).sort((a, b) => new Date(b) - new Date(a));
  const last7Days = dates.slice(0, 7);
  
  if (last7Days.length === 0) {
    historyList.innerHTML = '<div class="history-item">No history available yet</div>';
    return;
  }
  
  historyList.innerHTML = last7Days.map(date => {
    const summary = dailySummaries[date];
    const topDomains = Object.entries(summary.domainTotals || {})
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([domain, time]) => `${domain}: ${formatTime(time)}`)
      .join(', ');
    
    return `
      <div class="history-item">
        <div class="history-date">${date}</div>
        <div class="history-stats">
          Total: ${formatTime(summary.totalTime || 0)} | 
          ${summary.tabCount || 0} tabs | 
          ${summary.domainCount || 0} domains
        </div>
        ${topDomains ? `<div class="history-stats">Top: ${topDomains}</div>` : ''}
      </div>
    `;
  }).join('');
}

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  const domain = extractDomain(tab.url);
  
  // Display current domain
  document.getElementById("currentDomain").textContent = domain;
  
  chrome.storage.local.get(["timePerTab", "timePerDomain", "dailySummaries"], (data) => {
    // Display tab time
    const tabTime = data.timePerTab?.[tab.id] || 0;
    document.getElementById("tabTime").textContent = formatTime(tabTime);
    
    // Display domain time
    const domainTime = data.timePerDomain?.[domain] || 0;
    document.getElementById("domainTime").textContent = formatTime(domainTime);
    
    // Display today's totals
    const todayTotals = calculateTodayTotals(data.timePerTab || {}, data.timePerDomain || {});
    document.getElementById("todayTotal").textContent = formatTime(todayTotals.totalTime);
    document.getElementById("todayStats").textContent = 
      `${todayTotals.tabCount} tabs visited, ${todayTotals.domainCount} domains`;
    
    // Display history
    if (data.dailySummaries) {
      displayHistory(data.dailySummaries);
    }
  });
});

// History toggle functionality
document.getElementById('historyToggle').addEventListener('click', () => {
  const historySection = document.getElementById('historySection');
  const toggleButton = document.getElementById('historyToggle');
  
  if (historySection.style.display === 'none' || historySection.style.display === '') {
    historySection.style.display = 'block';
    toggleButton.textContent = 'Hide History';
  } else {
    historySection.style.display = 'none';
    toggleButton.textContent = 'Show History';
  }
});
