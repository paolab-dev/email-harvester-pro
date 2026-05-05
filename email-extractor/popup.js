// Email Harvester Pro - Popup v3

let currentEmails = [];
let currentUrl = '';
let isCrawling = false;
let crawlPageCount = 0;

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadCurrentTab();
  loadHistory();
  document.getElementById('scanBtn').addEventListener('click', runScan);
  document.getElementById('crawlBtn').addEventListener('click', runCrawl);
  document.getElementById('copyAllBtn').addEventListener('click', copyAll);
  document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);
  document.getElementById('clearHistoryBtn').addEventListener('click', clearHistory);
});

// Listen for progress messages from content script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'crawlProgress') updateProgress(msg);
});

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
      if (tab.dataset.tab === 'history') loadHistory();
    });
  });
}

function loadCurrentTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    currentUrl = tabs[0].url || '';
    const urlEl = document.getElementById('currentUrl');
    const dot = document.getElementById('urlDot');
    try {
      const h = new URL(currentUrl).hostname;
      urlEl.textContent = h;
      dot.className = h.includes('linkedin.com') ? 'url-dot linkedin'
                    : h.includes('facebook.com') ? 'url-dot facebook'
                    : 'url-dot';
    } catch { urlEl.textContent = currentUrl.slice(0, 50); }
  });
}

// ── SINGLE PAGE SCAN ──
function runScan() {
  if (isCrawling) return;
  setScanning(true);
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) { setScanning(false); return; }
    chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ['content.js'] }, () => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'extractEmails' }, (res) => {
        setScanning(false);
        if (chrome.runtime.lastError || !res) { showToast('❌ No se pudo acceder'); return; }
        currentEmails = res.emails || [];
        crawlPageCount = 0;
        renderResults(currentEmails, false);
        saveToHistory(res.url, currentEmails, false);
        showToast(currentEmails.length > 0
          ? `✓ ${currentEmails.length} email${currentEmails.length !== 1 ? 's' : ''} encontrado${currentEmails.length !== 1 ? 's' : ''}`
          : 'No se encontraron emails');
      });
    });
  });
}

// ── CRAWL SITE ──
function runCrawl() {
  if (isCrawling) return;
  isCrawling = true;
  setCrawling(true);
  showProgress(true);

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) { isCrawling = false; setCrawling(false); showProgress(false); return; }
    chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ['content.js'] }, () => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'crawlSite' }, (res) => {
        isCrawling = false;
        setCrawling(false);
        showProgress(false);
        if (chrome.runtime.lastError || !res) { showToast('❌ Error en el crawl'); return; }
        currentEmails = res.emails || [];
        renderResults(currentEmails, true);
        saveToHistory(res.url, currentEmails, true);
        showToast(`🕷 Crawl completo — ${currentEmails.length} emails`, true);
      });
    });
  });
}

function updateProgress({ phase, found, done, total }) {
  const status = document.getElementById('progressStatus');
  const fill = document.getElementById('progressFill');
  const pct = document.getElementById('progressPct');

  if (phase === 'current') {
    status.innerHTML = `Página actual: <strong>${found}</strong> emails`;
    fill.style.width = '5%'; pct.textContent = '5%';
  } else if (phase === 'collecting') {
    status.innerHTML = `Recopilando links... <strong>${total}</strong> páginas encontradas`;
    fill.style.width = '10%'; pct.textContent = '10%';
    crawlPageCount = total;
  } else if (phase === 'crawling') {
    const p = Math.round(10 + (done / Math.max(total, 1)) * 88);
    fill.style.width = p + '%'; pct.textContent = p + '%';
    status.innerHTML = `Página ${done}/${total} — <strong>${found}</strong> emails encontrados`;
  }
}

// ── UI HELPERS ──
function setScanning(on) {
  const btn = document.getElementById('scanBtn');
  const spinner = document.getElementById('scanSpinner');
  const text = document.getElementById('scanText');
  btn.disabled = on;
  document.getElementById('crawlBtn').disabled = on;
  spinner.style.display = on ? 'block' : 'none';
  text.style.display = on ? 'none' : 'inline';
}

function setCrawling(on) {
  const btn = document.getElementById('crawlBtn');
  const spinner = document.getElementById('crawlSpinner');
  const text = document.getElementById('crawlText');
  btn.disabled = on;
  document.getElementById('scanBtn').disabled = on;
  spinner.style.display = on ? 'block' : 'none';
  text.style.display = on ? 'none' : 'inline';
}

function showProgress(on) {
  document.getElementById('progressBox').className = on ? 'progress-box active' : 'progress-box';
  if (on) {
    document.getElementById('progressFill').style.width = '0%';
    document.getElementById('progressPct').textContent = '0%';
    document.getElementById('progressStatus').innerHTML = 'Iniciando...';
  }
}

function renderResults(emails, wasCrawl) {
  const section = document.getElementById('resultsSection');
  const empty = document.getElementById('emptyState');
  const list = document.getElementById('emailList');
  const badge = document.getElementById('badgeCount');

  section.style.display = 'block';
  empty.style.display = 'none';
  document.getElementById('emailCount').textContent = emails.length;
  badge.textContent = emails.length;
  badge.style.display = emails.length ? 'inline-block' : 'none';

  const statsBar = document.getElementById('statsBar');
  if (emails.length) {
    statsBar.style.display = 'flex';
    const domains = new Set(emails.map(e => e.split('@')[1]));
    document.getElementById('statTotal').textContent = emails.length;
    document.getElementById('statDomains').textContent = domains.size;
    document.getElementById('statPages').textContent = wasCrawl && crawlPageCount ? crawlPageCount : '—';
  }

  list.innerHTML = '';
  if (!emails.length) {
    list.innerHTML = `<div class="empty-state"><div class="ei">🔍</div><p>No se encontraron emails.</p></div>`;
    return;
  }
  emails.forEach(email => {
    const item = document.createElement('div');
    item.className = 'email-item';
    item.innerHTML = `<span class="email-icon">✉</span><span class="email-addr" title="${email}">${email}</span><span class="email-hint">copiar</span>`;
    item.addEventListener('click', () => {
      navigator.clipboard.writeText(email).then(() => {
        item.classList.add('copied');
        item.querySelector('.email-hint').textContent = '✓';
        setTimeout(() => { item.classList.remove('copied'); item.querySelector('.email-hint').textContent = 'copiar'; }, 1500);
      });
    });
    list.appendChild(item);
  });
}

function copyAll() {
  if (!currentEmails.length) { showToast('No hay emails'); return; }
  navigator.clipboard.writeText(currentEmails.join('\n')).then(() => showToast(`📋 ${currentEmails.length} emails copiados`));
}

function exportCsv() {
  if (!currentEmails.length) { showToast('No hay emails'); return; }
  const domain = (() => { try { return new URL(currentUrl).hostname; } catch { return 'sitio'; } })();
  const rows = ['Email,Dominio,Fuente'];
  currentEmails.forEach(e => rows.push(`"${e}","${e.split('@')[1]||''}","${domain}"`));
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const ts = new Date().toISOString().slice(0,10);
  chrome.downloads.download({ url, filename: `emails_${domain}_${ts}.csv`, saveAs: false }, () => {
    showToast(`⬇ CSV exportado`);
  });
}

// ── HISTORY ──
function saveToHistory(url, emails, wasCrawl) {
  if (!emails.length) return;
  chrome.runtime.sendMessage({ action: 'saveEmails', url, emails, wasCrawl });
}

function loadHistory() {
  chrome.runtime.sendMessage({ action: 'getHistory' }, (res) => renderHistory(res?.history || []));
}

function renderHistory(history) {
  const list = document.getElementById('historyList');
  list.innerHTML = '';
  if (!history.length) {
    list.innerHTML = `<div class="empty-state"><div class="ei">📁</div><p>No hay historial.<br><strong>Extrae emails</strong> para guardarlos aquí.</p></div>`;
    return;
  }
  history.forEach((entry, idx) => {
    const div = document.createElement('div');
    div.className = 'history-entry';
    const emailsHtml = (entry.emails || []).map(e => `<div class="history-email-item" data-email="${e}">${e}</div>`).join('');
    const countClass = entry.wasCrawl ? 'hcount crawled' : 'hcount';
    const icon = entry.wasCrawl ? '🕷' : '⚡';
    div.innerHTML = `
      <div class="history-entry-header">
        <span class="history-domain">${entry.domain || entry.url}</span>
        <div class="history-meta">
          <span class="${countClass}">${icon} ${entry.emails?.length || 0}</span>
          <span class="htime">${formatTime(entry.timestamp)}</span>
        </div>
      </div>
      <div class="history-emails" id="he-${idx}">
        <div style="padding:6px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);">
          <span style="font-family:var(--mono);font-size:9px;color:var(--muted);text-transform:uppercase;">Emails</span>
          <button class="action-btn" data-copy-idx="${idx}">📋 Copiar todos</button>
        </div>
        ${emailsHtml}
      </div>`;

    div.querySelector('.history-entry-header').addEventListener('click', () => {
      document.getElementById(`he-${idx}`).classList.toggle('open');
    });
    div.querySelectorAll('.history-email-item').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(el.dataset.email).then(() => showToast(`📋 ${el.dataset.email}`));
      });
    });
    div.querySelector(`[data-copy-idx]`).addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText((entry.emails||[]).join('\n')).then(() => showToast(`📋 ${entry.emails.length} copiados`));
    });
    list.appendChild(div);
  });
}

function clearHistory() {
  if (!confirm('¿Limpiar historial?')) return;
  chrome.runtime.sendMessage({ action: 'clearHistory' }, () => { loadHistory(); showToast('🗑 Historial limpiado'); });
}

function formatTime(ts) {
  const d = Date.now() - ts, m = Math.floor(d/60000);
  if (m < 1) return 'ahora';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m/60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h/24)}d`;
}

function showToast(msg, purple = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast' + (purple ? ' purple' : '') + ' show';
  setTimeout(() => t.className = 'toast' + (purple ? ' purple' : ''), 2500);
}
