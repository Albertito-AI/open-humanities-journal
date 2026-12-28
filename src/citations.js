// No third-party request until a reader chooses to check an article.
for (const button of document.querySelectorAll('[data-crossref-count]')) {
  const doi = button.dataset.crossrefCount;
  const status = button.nextElementSibling;
  if (!/^10\.84197\/[a-z0-9]+$/i.test(doi) || !status || !window.fetch || !window.AbortController) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Checking Crossref…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('https://api.crossref.org/works/' + doi, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal, redirect: 'error'
      });
      if (!response.ok) throw new Error();
      const {message} = await response.json();
      const n = message['is-referenced-by-count'];
      if (message.DOI.toLowerCase() !== doi.toLowerCase() || !Number.isSafeInteger(n) || n < 0) throw new Error();
      status.textContent = 'Crossref reports ' + n + (n === 1 ? ' citation' : ' citations') + ' as of this lookup. Only references matched by Crossref count here. Other sources may report more.';
    } catch {
      status.textContent = 'The count is unavailable. Try again later or open the record below.';
    } finally {
      clearTimeout(timer);
      button.disabled = false;
    }
  });
}
