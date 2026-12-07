// Pre-renders the Google Business Profile checklist and the empty-state summary into
// site/google-profile-check/index.html so the page does not jump when app.js runs.
// Run after editing site/google-profile-check/checklist.js:  node tools/gbp_prerender.js
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'site', 'google-profile-check');
const gbp = require(path.join(dir, 'checklist.js'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const list = gbp.groups().map((g) => {
  const items = g.items.map((it) =>
    `<label class="item"><input type="checkbox" name="item" value="${esc(it.id)}"><span class="item-copy"><span class="item-title">${esc(it.title)}</span><span class="item-detail">${esc(it.detail)}</span></span></label>`
  ).join('');
  return `<fieldset><legend>${esc(g.name)}</legend>${items}</fieldset>`;
}).join('');

const r = gbp.summarize([]);
let sum = `<h2 id="summary-heading">${esc(r.headline)}</h2><p class="score">${r.percent}% · ${r.done} of ${r.total} checked</p><p>Start with the primary category and the phone number. Check an item only when it is true on the live profile.</p>`;
if (r.next.length) sum += `<h3>What to fix next</h3><ol>${r.next.map((n) => `<li>${esc(n.next)}</li>`).join('')}</ol>`;

const f = path.join(dir, 'index.html');
let h = fs.readFileSync(f, 'utf8');
const sub = (name, inner) => {
  const re = new RegExp(`(<!-- gbp:${name} -->)[\\s\\S]*?(<!-- /gbp:${name} -->)`);
  if (!re.test(h)) throw new Error('marker missing: ' + name);
  h = h.replace(re, `$1${inner}$2`);
};
sub('list', list);
sub('summary', sum);
fs.writeFileSync(f, h);
console.log('prerendered', gbp.groups().length, 'groups');
