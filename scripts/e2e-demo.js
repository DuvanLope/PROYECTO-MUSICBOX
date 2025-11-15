const puppeteer = require('puppeteer');

(async () => {
  const url = 'http://[::1]:5173/?dev_prefs=1';
  console.log('Starting E2E demo against', url);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-setuid-sandbox'] });
  const page = await browser.newPage();

  const logs = [];
  page.on('console', msg => {
    logs.push({ type: msg.type(), text: msg.text() });
    console.log('PAGE LOG:', msg.type(), msg.text());
  });

  page.on('pageerror', err => {
    console.error('PAGE ERROR:', err.toString());
  });

  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });

    // Wait for demo button
    try {
      await page.waitForSelector('button', { timeout: 6000 });
    } catch (e) {
      console.error('No buttons found on page');
    }

    // Click "Usar demo (sin login)" if present using a page $$eval to avoid XPath issues
    const clickedDemo = await page.$$eval('button', (buttons) => {
      const btn = buttons.find(b => /usar demo/i.test(b.innerText));
      if (btn) { btn.click(); return true; }
      return false;
    }).catch(() => false);
    if (clickedDemo) {
      console.log('Clicked demo button');
    } else {
      console.log('Demo button not found, attempting to click first button on page');
      const firstBtn = await page.$('button');
      if (firstBtn) await firstBtn.click();
    }

  // Wait a short time for client-side app to render
  const sleep = (ms) => new Promise(res => setTimeout(res, ms));
  await sleep(3000);

  // Click 'Cambiar preferencias' to open selector (try multiple strategies) and wait for the artist search input
  const tryOpenPreferences = async () => {
    // strategy 1: XPath on buttons
    const xpaths = [
      "//button[contains(translate(normalize-space(string(.)), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'cambiar preferencias')]",
      "//*[contains(translate(normalize-space(string(.)), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'cambiar preferencias')]",
    ];
    for (const xp of xpaths) {
      try {
        const handles = await page.$x(xp);
        if (handles && handles.length) {
          for (const h of handles) {
            try { await h.click(); await page.waitForTimeout(300); } catch (e) {}
          }
          return true;
        }
      } catch (e) {}
    }
    // strategy 2: fallback to scanning and clicking any element with text
    try {
      await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null);
        let node;
        while (node = walker.nextNode()) {
          try {
            if (node instanceof HTMLElement && /cambiar preferencias/i.test(node.innerText || '')) {
              node.click();
              break;
            }
          } catch (e) {}
        }
      });
      return true;
    } catch (e) {
      return false;
    }
  };

  try {
    const opened = await tryOpenPreferences();
    console.log('Attempted to open preferences (result):', opened);
  } catch (e) {
    console.log('Error attempting to open preferences:', e.message);
  }

  // Wait for the artist search input to appear (longer timeout) with multiple fallbacks
  try {
    // Try common selector first
    let inputHandle = await page.$('input[placeholder*="Buscar"]') || await page.$('input[placeholder*="buscar"]');
    if (!inputHandle) {
      // Try XPath case-insensitive contains
      const xpath = "//input[contains(translate(@placeholder, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'buscar')]";
      const handles = await page.$x(xpath);
      if (handles && handles.length) inputHandle = handles[0];
    }

    // If not found yet, retry opening preferences and wait a bit, up to 3 attempts
    let attempts = 0;
    while (!inputHandle && attempts < 3) {
      attempts++;
      try { await tryOpenPreferences(); } catch (e) {}
      await page.waitForTimeout(800);
      inputHandle = await page.$('input[placeholder*="Buscar"]') || await page.$('input[placeholder*="buscar"]');
      if (!inputHandle) {
        const xpath = "//input[contains(translate(@placeholder, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'buscar')]";
        const handles = await page.$x(xpath);
        if (handles && handles.length) inputHandle = handles[0];
      }
    }

    if (!inputHandle) throw new Error('artist input not found');
    // Type an arbitrary artist and press Enter to add
  await inputHandle.type ? await inputHandle.type('Adele') : await page.type('input[placeholder*="Buscar"]', 'Adele');
    await page.keyboard.press('Enter');
    console.log('Typed and added artist Adele');
    await sleep(1000);

    // Continue flow: click 'Continuar' then '¡Empezar!'
    await page.$$eval('button', (buttons) => {
      const cont = buttons.find(b => /continuar/i.test(b.innerText));
      if (cont) cont.click();
    });
    await sleep(500);
    await page.$$eval('button', (buttons) => {
      const start = buttons.find(b => /¡empezar!/i.test(b.innerText) || /empezar/i.test(b.innerText));
      if (start) start.click();
    });
    console.log('Completed preferences flow');
    await sleep(6000);
  } catch (e) {
    console.log('Preferences flow not available or timed out:', e.message);
  }

    // Try to detect number of songs badge or the text 'canciones' on the page
    const hasSongsText = await page.waitForFunction(() => {
      return /\bcancione?s?\b/i.test(document.body.innerText || '');
    }, { timeout: 20000 }).then(() => true).catch(() => false);
    if (hasSongsText) {
      const bodyText = await page.evaluate(() => document.body.innerText);
      const match = bodyText.match(/\b(\d+)\s+cancione?s?\b/i);
      console.log('Songs text present on page, match:', match ? match[0] : '(no numeric badge)');
    } else {
      console.log('No songs text found within timeout');
    }

    // Try to click a preview play button inside the playlist (small buttons that contain play/pause icons or text)
    const clickedAnyPlay = await page.$$eval('button', (buttons) => {
      // Prefer buttons near track rows by checking text content for play characters
      const playBtn = buttons.find(b => /\u25b6|play|\u23f8|\bReproducir\b/i.test(b.innerText));
      if (playBtn) { playBtn.click(); return true; }
      // fallback: click the first button
      if (buttons.length) { buttons[0].click(); return true; }
      return false;
    }).catch(() => false);
    console.log('Clicked a play-like button?', clickedAnyPlay);

  // Capture screenshot
  await page.screenshot({ path: 'e2e-demo-result.png', fullPage: true });
    console.log('Screenshot saved to e2e-demo-result.png');

  // Wait a bit to collect logs
  await sleep(5000);

  } catch (e) {
    console.error('E2E script error:', e.message);
  } finally {
    await browser.close();
    console.log('E2E finished. Console logs captured:', logs.length);
  }
})();
