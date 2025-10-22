chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  chrome.storage.local.get("timePerTab", (data) => {
    const seconds = (data.timePerTab?.[tab.id] || 0) / 1000;
    document.getElementById("time").textContent = seconds.toFixed(1) + " seconds";
  });
});
