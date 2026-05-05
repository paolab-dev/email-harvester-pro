chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ emailHistory: [] });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveEmails') {
    chrome.storage.local.get(['emailHistory'], (result) => {
      const history = result.emailHistory || [];
      const entry = {
        url: request.url,
        domain: (() => { try { return new URL(request.url).hostname; } catch { return request.url; } })(),
        emails: request.emails,
        wasCrawl: request.wasCrawl || false,
        timestamp: Date.now()
      };
      const idx = history.findIndex(h => h.url === request.url);
      if (idx >= 0) history[idx] = entry; else history.unshift(entry);
      if (history.length > 500) history.splice(500);
      chrome.storage.local.set({ emailHistory: history }, () => sendResponse({ success: true }));
    });
    return true;
  }
  if (request.action === 'getHistory') {
    chrome.storage.local.get(['emailHistory'], (result) => sendResponse({ history: result.emailHistory || [] }));
    return true;
  }
  if (request.action === 'clearHistory') {
    chrome.storage.local.set({ emailHistory: [] }, () => sendResponse({ success: true }));
    return true;
  }
});
