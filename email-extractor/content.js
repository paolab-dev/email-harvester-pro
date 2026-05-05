// Email Harvester Pro - Content Script v3
(function() {
  'use strict';

  const EMAIL_RE = /[a-zA-Z0-9][a-zA-Z0-9._%+\-]{0,62}@[a-zA-Z0-9][a-zA-Z0-9.\-]{1,100}\.[a-zA-Z]{2,13}/g;
  const OBFUS_RE = /[a-zA-Z0-9._%+\-]{2,}[ \t]*[\[\(]?[ \t]*(?:at|AT)[ \t]*[\]\)]?[ \t]*[a-zA-Z0-9.\-]{2,}[ \t]*[\[\(]?[ \t]*(?:dot|DOT)[ \t]*[\]\)]?[ \t]*[a-zA-Z]{2,13}/g;
  const ENTITY_RE = /[a-zA-Z0-9._%+\-]{2,}&#64;[a-zA-Z0-9.\-]{2,}\.[a-zA-Z]{2,13}/g;

  const VALID_TLDS = new Set([
    'com','net','org','edu','gov','mil','int','io','co','ai','app','dev',
    'info','biz','name','pro','mobi','tel','aero','coop','museum',
    'web','tech','digital','online','site','store','shop','blog','cloud','media',
    'agency','studio','design','marketing','consulting','services','solutions',
    'software','systems','network','email','news','social','health','care','legal',
    'finance','money','bank','realty','estate','construction','science','research',
    'education','university','academy','training','support','center','global',
    'group','company','business','corp','inc','ltd','llc','me','tv','cc','ws',
    'us','uk','ca','au','de','fr','es','it','pt','nl','be','ch','at','se','no',
    'dk','fi','pl','cz','hu','ro','bg','hr','sk','si','ee','lv','lt','ie','gr',
    'tr','ru','ua','by','kz','ge','am','az','md','rs','ba','mk','al','cy','mt',
    'is','lu','li','ad','mc','sm','va','mx','ar','br','cl','pe','ve','ec',
    'bo','py','uy','cr','pa','gt','hn','sv','ni','do','cu','pr','jm','tt',
    'cn','jp','kr','in','id','ph','vn','th','my','sg','pk','bd','lk','np',
    'mm','kh','la','mn','tw','hk','mo','nz','fj','za','ng','ke','et','gh',
    'tz','ug','zw','zm','mz','ao','cm','ci','sn','ma','dz','eg','ae','sa',
    'il','jo','lb','iq','ir','kw','bh','qa','om','af','uz','tj','kg','tm',
    'club','fun','live','life','space','world','today','show','style',
    'click','link','top','xyz','zone','run','fit','gym','food','pizza','coffee',
    'beer','wine','bar','pub','cafe','hotel','loans','credit','cash','pay','tax',
    'law','firm','doctor','dental','clinic','hospital','pharmacy',
    'church','ngo','foundation','events','deals','sale','market','trade',
    'game','games','play','sport','team','golf','dance','music','band',
    'radio','video','film','photo','art','ink','hair','spa','salon','beauty',
    'fashion','shoes','watch','jewelry','gift','toys','baby','pet','dog','cat',
    'farm','garden','flowers','wedding','travel','tours','eco','solar','energy',
    'bio','yoga','guru','expert','ninja','rocks','cool','best','plus','next',
  ]);

  const BLOCKED_DOMAINS = new Set([
    'cloudflare.com','cloudflareinsights.com','googletagmanager.com',
    'google-analytics.com','googleapis.com','gstatic.com','doubleclick.net',
    'facebook.net','fbcdn.net','amplitude.com','segment.io','segment.com',
    'hotjar.com','intercom.io','mixpanel.com','sentry.io','rollbar.com',
    'newrelic.com','datadoghq.com','jsdelivr.net','unpkg.com','cdnjs.com',
    'amazonaws.com','cloudfront.net','fastly.net','akamaihd.net',
    'w3.org','schema.org','example.com','example.org','test.com',
    'domain.com','yourdomain.com','yoursite.com','website.com',
  ]);

  const CODE_RE = /^(replace|location|window|document|function|prototype|return|undefined|null|object|string|number|boolean|array|push|pop|split|join|apply|call|bind|then|catch|async|await|import|export|const|class|typeof|void|delete|throw|error|event|target|parent|child|node|element|render|mount|update|destroy|init|config|options|params|query|filter|forEach|find|reduce|keys|values|entries|assign|create|freeze|abs|now|max|min|floor|ceil|round|sqrt|random|layer|player|maker|loader|handler|wrapper|builder|parser|reader|writer|sender|receiver|listener|observer|controller|manager|service|factory|provider|resolver|formatter|validator|converter|transformer|processor|generator|scheduler|executor|compiler|renderer|dispatcher|emitter|subscriber|publisher|connector|adapter|proxy|decorator|strategy|command|mediator|visitor|singleton|composite)$/i;

  function isValidEmail(raw) {
    const email = raw.trim().toLowerCase();
    if (email.length < 6 || email.length > 254) return false;
    const atIdx = email.lastIndexOf('@');
    if (atIdx < 1) return false;
    const local = email.slice(0, atIdx);
    const domain = email.slice(atIdx + 1);

    if (local.length < 1 || local.length > 64) return false;
    if (/\.\./.test(local)) return false;
    if (local.startsWith('.') || local.endsWith('.')) return false;
    if ((local.match(/\./g) || []).length > 3) return false;
    if (CODE_RE.test(local)) return false;
    if (/^\d+\.\d+/.test(local)) return false;

    const parts = domain.split('.');
    if (parts.length < 2 || parts.length > 6) return false;
    if (parts.some(p => p.length === 0)) return false;

    const tld = parts[parts.length - 1];
    const sld = parts[parts.length - 2];
    if (!VALID_TLDS.has(tld)) return false;
    if (sld.length < 2) return false;
    if (CODE_RE.test(sld)) return false;

    const base = parts.slice(-2).join('.');
    if (BLOCKED_DOMAINS.has(domain) || BLOCKED_DOMAINS.has(base)) return false;
    if (/\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|ts|json|xml|woff|ttf|eot|map)$/i.test(email)) return false;

    return true;
  }

  function extractEmailsFromHTML(html) {
    const found = new Set();
    const m1 = html.match(EMAIL_RE) || [];
    m1.forEach(e => { if (isValidEmail(e)) found.add(e.trim().toLowerCase()); });
    const m2 = html.match(ENTITY_RE) || [];
    m2.forEach(e => {
      const n = e.replace(/&#64;/g, '@');
      if (isValidEmail(n)) found.add(n.toLowerCase());
    });
    return found;
  }

  function extractFromDOM() {
    const found = new Set();

    if (document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const tag = node.parentElement && node.parentElement.tagName
            ? node.parentElement.tagName.toUpperCase() : '';
          return ['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(tag)
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
      });
      let node;
      while ((node = walker.nextNode())) {
        const t = node.nodeValue || '';
        (t.match(EMAIL_RE) || []).forEach(e => { if (isValidEmail(e)) found.add(e.toLowerCase()); });
        EMAIL_RE.lastIndex = 0;
        (t.match(OBFUS_RE) || []).forEach(raw => {
          const n = raw
            .replace(/[ \t]*[\[\(]?[ \t]*(?:at|AT)[ \t]*[\]\)]?[ \t]*/g, '@')
            .replace(/[ \t]*[\[\(]?[ \t]*(?:dot|DOT)[ \t]*[\]\)]?[ \t]*/g, '.')
            .replace(/\s+/g, '');
          if (isValidEmail(n)) found.add(n.toLowerCase());
        });
        OBFUS_RE.lastIndex = 0;
      }
    }

    document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
      const e = (a.getAttribute('href') || '').replace('mailto:', '').split('?')[0].trim();
      if (isValidEmail(e)) found.add(e.toLowerCase());
    });

    document.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(attr => {
        if (/email|mail|contact/i.test(attr.name) && isValidEmail(attr.value)) {
          found.add(attr.value.toLowerCase());
        }
      });
    });

    document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
      try {
        const m = (s.textContent || '').match(EMAIL_RE) || [];
        m.forEach(e => { if (isValidEmail(e)) found.add(e.toLowerCase()); });
        EMAIL_RE.lastIndex = 0;
      } catch(e) {}
    });

    if (window.location.hostname.includes('linkedin.com')) {
      ['.pv-contact-info__contact-type','.ci-email','[data-field="email_addresses"]'].forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
          (el.textContent||'').match(EMAIL_RE)||[];
          EMAIL_RE.lastIndex = 0;
        });
      });
    }

    return found;
  }

  function getInternalLinks(baseUrl) {
    const base = new URL(baseUrl);
    const links = new Set();
    const PRIORITY = [
      '/contact','/contact-us','/contacto','/contactanos',
      '/about','/about-us','/sobre-nosotros','/acerca',
      '/team','/our-team','/equipo','/staff','/people',
      '/company','/empresa','/quienes-somos','/who-we-are',
      '/info','/help','/support','/services','/servicios',
      '/locations','/offices','/sucursales','/branches',
      '/directory','/directorio','/members','/miembros',
    ];
    PRIORITY.forEach(p => links.add(base.origin + p));

    document.querySelectorAll('a[href]').forEach(a => {
      try {
        const url = new URL(a.getAttribute('href'), base.origin);
        if (url.hostname === base.hostname &&
            !url.pathname.match(/\.(pdf|zip|png|jpg|gif|svg|mp4|mp3|css|js|woff)$/i)) {
          links.add(url.origin + url.pathname);
        }
      } catch(e) {}
    });

    links.delete(baseUrl);
    links.delete(base.origin + base.pathname);
    links.delete(base.origin + '/');
    links.delete(base.origin);
    return Array.from(links).slice(0, 50);
  }

  async function fetchAndExtract(url) {
    try {
      const res = await fetch(url, {
        method: 'GET', credentials: 'omit',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return new Set();
      const html = await res.text();
      return extractEmailsFromHTML(html);
    } catch(e) { return new Set(); }
  }

  async function crawlSite(onProgress) {
    const allEmails = new Set();
    extractFromDOM().forEach(e => allEmails.add(e));
    onProgress({ phase: 'current', found: allEmails.size, done: 0, total: 0 });

    const links = getInternalLinks(window.location.href);
    onProgress({ phase: 'collecting', found: allEmails.size, done: 0, total: links.length });

    const BATCH = 5;
    let done = 0;
    for (let i = 0; i < links.length; i += BATCH) {
      const batch = links.slice(i, i + BATCH);
      const results = await Promise.all(batch.map(url => fetchAndExtract(url)));
      results.forEach(set => set.forEach(e => allEmails.add(e)));
      done += batch.length;
      onProgress({ phase: 'crawling', found: allEmails.size, done, total: links.length });
    }
    return Array.from(allEmails).sort();
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractEmails') {
      try {
        const emails = Array.from(extractFromDOM()).sort();
        sendResponse({ success: true, emails, url: window.location.href });
      } catch(err) {
        sendResponse({ success: false, error: err.message, emails: [] });
      }
      return true;
    }

    if (request.action === 'crawlSite') {
      crawlSite((progress) => {
        try { chrome.runtime.sendMessage({ action: 'crawlProgress', ...progress }); } catch(e) {}
      }).then(emails => {
        sendResponse({ success: true, emails, url: window.location.href });
      }).catch(err => {
        sendResponse({ success: false, error: err.message, emails: [] });
      });
      return true;
    }

    return true;
  });

})();
