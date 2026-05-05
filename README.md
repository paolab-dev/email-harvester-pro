# 📧 Email Harvester Pro

> Chrome extension that extracts real emails from any website, LinkedIn, and Facebook — with single-page scan and full site crawl mode.

![Version](https://img.shields.io/badge/version-1.0.0-00e5a0?style=flat-square)
![Manifest](https://img.shields.io/badge/manifest-v3-7c6aff?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

---

## ✨ Features

- **⚡ Single page scan** — instantly extracts all emails from the current page
- **🕷 Site crawl mode** — automatically visits up to 50 pages of the same domain (`/contact`, `/about`, `/team`, internal links, and more)
- **🔍 Multi-method detection:**
  - Standard emails in visible text
  - `mailto:` links
  - Obfuscated emails (`user [at] domain [dot] com`)
  - HTML entity encoding (`&#64;`)
  - JSON-LD structured data
  - `data-email` attributes
- **✅ Smart filtering** — TLD whitelist (~300 valid TLDs) eliminates JavaScript false positives
- **📋 Copy to clipboard** — copy all or individual emails with one click
- **⬇ Export to CSV** — saves email + domain + source
- **📁 Session history** — keeps track of all previous scans
- **🔗 LinkedIn & Facebook** — dedicated selectors for contact sections

---

## 🚀 Installation

This extension is not on the Chrome Web Store. Install it manually in Developer Mode:

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (top right toggle)
4. Click **"Load unpacked"**
5. Select the `email-extractor/` folder
6. The extension icon will appear in your toolbar

---

## 🛠 How to use

### Single page scan
Navigate to any website and click **⚡ Esta página**. The extension scans the current page only.

### Site crawl
Click **🕷 Crawl sitio** to automatically crawl the entire site. The extension will:
1. Scan the current page
2. Discover internal links
3. Visit priority pages (`/contact`, `/about`, `/team`, `/staff`, `/company`, etc.)
4. Show a real-time progress bar

### Export results
- **📋 Copiar** — copies all found emails to clipboard (one per line)
- **⬇ CSV** — downloads a `.csv` file with columns: `Email`, `Domain`, `Source`

---

## 📁 File structure

```
email-extractor/
├── manifest.json       # Extension config (Manifest V3)
├── content.js          # Email extraction engine (injected into pages)
├── background.js       # Service worker (history storage)
├── popup.html          # Extension UI
├── popup.js            # UI logic
└── icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

---

## 🔒 Permissions

| Permission | Reason |
|---|---|
| `activeTab` | Access the current tab's content |
| `scripting` | Inject the extraction script |
| `storage` | Save scan history locally |
| `clipboardWrite` | Copy emails to clipboard |
| `downloads` | Export CSV files |
| `<all_urls>` | Work on any website |

All data stays **local on your machine**. Nothing is sent to any server.

---

## 🧠 How email detection works

The extension uses a multi-layer approach:

1. **DOM TreeWalker** — reads only visible text nodes, skipping `<script>` and `<style>` tags to avoid JavaScript false positives
2. **TLD whitelist** — validates against ~300 known TLDs instead of accepting any letter sequence
3. **Keyword blacklist** — rejects strings containing JS reserved words (`replace`, `location`, `window`, etc.)
4. **Domain blacklist** — ignores tracking/analytics domains (Cloudflare, Google Analytics, Segment, etc.)
5. **Structural rules** — rejects version numbers, file extensions, and paths with too many dots

---

## 🌐 Platform-specific support

| Platform | Method |
|---|---|
| Any website | TreeWalker + mailto + data attributes + JSON-LD |
| LinkedIn | Contact info section selectors |
| Facebook | `[data-testid="contact_email"]` + main content |

---

## 📌 Known limitations

- LinkedIn hides emails behind authentication — only shows emails visible to your logged-in account
- Some SPAs (React/Vue/Angular) may require scrolling to load content before scanning
- Sites with aggressive bot protection may block fetch requests during crawl mode

---

## 👩‍💻 Author

Made by [paolab-dev](https://github.com/paolab-dev)

---

## 📄 License

MIT — free to use, modify, and distribute.
