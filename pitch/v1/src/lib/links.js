/* Live links for the PDF reader: <a data-go="host/path"> gets its https href at load, so Chrome writes a clickable
   link annotation into the PDF. Nothing is fetched; the deck itself stays offline. */
document.querySelectorAll('a[data-go]').forEach(a => { a.href = 'https://' + a.dataset.go; a.target = '_blank'; a.rel = 'noopener' })
