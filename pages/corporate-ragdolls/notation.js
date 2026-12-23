/* Code colours and formulas for the guide and its wiki. */

/* ───────── syntax highlighting: one pass over each line ─────────
   Every line is its own block, so a long one wraps with a hanging indent instead of scrolling sideways. */
const TOKENS = /(\/\/.*)|('(?:[^'\\\n]|\\.)*'|`[^`]*`)|\b(const|let|function|return|for|while|if|else|of|new|true|false|null)\b|(\b0x[\da-fA-F]+\b|\b\d+(?:\.\d+)?\b|(?<![\w)\].])\.\d+\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([─├└│]+)/g;
const KINDS = ['note', 'str', 'word', 'num', 'call', 'tree'];
const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function colour(code) {
  let out = '', from = 0;
  for (const m of code.matchAll(TOKENS)) { const i = m.slice(1).findIndex(q => q !== undefined); out += escapeHtml(code.slice(from, m.index)) + `<span class="k-${KINDS[i]}">${escapeHtml(m[0])}</span>`; from = m.index + m[0].length; }
  return out + escapeHtml(code.slice(from));
}

/* ───────── formulas ─────────
   <span class="tex" data-tex="…">plain version</span>, or class "tex block" for one on its own line.
   The plain version stays if MathJax can't be loaded, and is what screen readers say. */
window.MathJax = { startup: { typeset: false }, options: { enableMenu: false }, svg: { fontCache: 'local' } };
const mathReady = new Promise(ok => {
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js'; s.async = true;
  s.onload = () => MathJax.startup.promise.then(() => { document.head.append(MathJax.svgStylesheet()); ok(true); }, () => ok(false)); s.onerror = () => ok(false);
  document.head.append(s);
});
const tex = (t, plain, block) => `<span class="tex${block ? ' block' : ''}" data-tex="${escapeHtml(t).replace(/"/g, '&quot;')}">${escapeHtml(plain)}</span>`;

async function notation(root) {
  root.querySelectorAll('pre:not(.done)').forEach(p => { p.innerHTML = p.textContent.split('\n').map(l => { const d = l.search(/\S|$/); return `<span class="line" style="--in:${d}ch">${colour(l.slice(d)) || ' '}</span>`; }).join(''); p.classList.add('done'); });
  const list = [...root.querySelectorAll('.tex:not([role])')]; list.forEach(e => { e.setAttribute('role', 'img'); e.setAttribute('aria-label', e.textContent); });
  if (!list.length || !await mathReady) return;
  for (const e of list) if (e.isConnected) e.replaceChildren(MathJax.tex2svg(e.dataset.tex, { display: e.classList.contains('block') }));
}
