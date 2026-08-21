/*
 * STX Capture bookmarklet source.
 * Change DASHBOARD_URL if the repository is hosted somewhere other than GitHub Pages.
 * The payload is written to the URL fragment so it is not sent to the web server.
 */
(() => {
  const DASHBOARD_URL = 'https://stx-pro.github.io/mini-dev-tools/daily-capture/';
  const payload = {
    title: document.title,
    url: location.href,
    selection: String(getSelection?.() || '').slice(0, 600),
    captured_at: new Date().toISOString()
  };
  const target = `${DASHBOARD_URL}#capture=${encodeURIComponent(JSON.stringify(payload))}`;
  window.open(
    target,
    'stxpro-daily-capture',
    'popup,width=960,height=760,noopener,noreferrer'
  );
})();
