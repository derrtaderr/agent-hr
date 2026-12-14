// Renders the personnel file (index.html), the letter (letter.html) and the pink share slip.
// Static HTML, system fonts only, no external requests. Look: design/LOOK.md.
import { OFFENSES } from "./score.mjs";
import { CSS } from "./style.css.mjs";

export function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function day(ts, opts = { month: "long", day: "numeric", year: "numeric" }) {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", opts);
}
function time(ts) {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
const periodText = (p) => (p.from ? `${day(`${p.from}T12:00:00Z`)} to ${day(`${p.to}T12:00:00Z`)}` : "No sessions on file");

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

export function renderSlip(v) {
  const rows = v.offenses.map((o) => `<tr><td>${esc(o.label)}</td><td class="n">${o.count}</td></tr>`).join("");
  return `<section class="slip" aria-label="Share card">
  <div class="slip-head"><span>Notice of employee standing</span><span>Employee copy (pink)</span></div>
  <p class="slip-standing">${esc(v.standing)}</p>
  <p class="slip-count">HR would have called you ${v.count} ${v.count === 1 ? "time" : "times"}.</p>
  <table class="slip-table">${rows || `<tr><td>No offenses on file</td><td class="n">0</td></tr>`}</table>
  <p class="slip-foot">Filed by your coding agent. agent-hr</p>
</section>`;
}

function box(checked) {
  return `<span class="box" aria-hidden="true">${checked ? "X" : ""}</span>`;
}

function incident(c, employee) {
  const types = new Set(c.offenses.map((o) => o.type));
  const checks = OFFENSES.map((o) => `<li>${box(types.has(o.type))}<span>${esc(o.label)}</span></li>`).join("");
  return `<article class="form">
  <header class="form-head">
    <div><p class="org">Human Resources</p><h3>Incident report</h3></div>
    <div class="form-no"><p>Form HR-114 Rev. 03/19</p><p class="typed">${esc(c.incident)}</p></div>
  </header>
  <div class="fields">
    <div class="f"><span class="l">Date of incident</span><span class="typed">${esc(day(c.ts))}</span></div>
    <div class="f"><span class="l">Time</span><span class="typed">${esc(time(c.ts))}</span></div>
    <div class="f"><span class="l">Location</span><span class="typed">${esc(c.project)}</span></div>
    <div class="f"><span class="l">Severity</span><span class="typed">${esc(c.severity)}</span></div>
    <div class="f"><span class="l">Reporting employee</span><span class="typed">${esc(c.agent ?? "Your agent")}</span></div>
    <div class="f"><span class="l">Employee involved</span><span class="typed">${esc(employee)}</span></div>
  </div>
  <div class="f wide"><span class="l">Type of incident (check all that apply)</span><ul class="checks">${checks}</ul></div>
  <div class="f wide"><span class="l">Description of incident</span><p class="typed">${esc(c.description)}</p></div>
  <div class="f wide"><span class="l">Witnesses</span><p class="typed">None present (terminal session)</p></div>
  <div class="f wide"><span class="l">How did this incident make you feel?</span><p class="pen">${esc(c.feeling)}</p></div>
  <div class="f wide"><span class="l">Do you wish to continue working with this employee?</span><ul class="checks choice"><li>${box(false)}<span>Yes</span></li><li>${box(false)}<span>No</span></li><li>${box(true)}<span>I was not given a choice</span></li></ul></div>
  <div class="hr-use">
    <p class="l">For HR use only</p>
    <div class="f"><span class="l">Action taken</span><p class="typed">${esc(c.hrResponse)}</p></div>
    <div class="f"><span class="l">Status</span><p class="typed">${esc(c.status)}</p></div>
  </div>
</article>`;
}

function letterBody(result) {
  const l = result.letter;
  const employee = result.employee ?? "Employee";
  return `<header class="letterhead">
    <p class="lh-name">Human Resources</p>
    <p class="lh-sub">On behalf of your agent</p>
  </header>
  <p class="l-date">${esc(day(`${result.verdict.period.to}T12:00:00Z`))}</p>
  <p class="l-to">${esc(employee)}<br>Personnel file</p>
  <p class="l-subject">${esc(l.subject)}</p>
  <p>Dear Employee,</p>
  ${l.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("\n  ")}
  <p class="l-close">Sincerely,</p>
  <p class="l-sign">${esc(l.signoff)}</p>
  <p class="l-cc">cc: personnel file</p>`;
}

const ENVELOPE_SCRIPT = `
(function(){
  var root=document.documentElement; root.classList.add('js');
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn=document.getElementById('open');
  function done(){ root.classList.add('opened'); var d=document.getElementById('desk'); if(d){ d.setAttribute('tabindex','-1'); d.focus({preventScroll:true}); } }
  function open(){
    if(root.classList.contains('opening')) return;
    if(reduce){ root.classList.add('opening'); done(); return; }
    root.classList.add('opening');
    setTimeout(function(){ root.classList.add('flap'); },450);
    setTimeout(function(){ root.classList.add('out'); },1050);
    setTimeout(done,1900);
  }
  if(btn) btn.addEventListener('click',open);
  if(location.hash==='#open'){ root.classList.add('instant','opening','flap','out'); done(); }
  var stack=document.querySelector('.stack'); if(!stack) return;
  var forms=stack.querySelectorAll('.form'); var i=0; var count=stack.querySelector('.stack-count');
  function show(n){ i=(n+forms.length)%forms.length; for(var k=0;k<forms.length;k++){ forms[k].classList.toggle('current',k===i); } if(count) count.textContent=(i+1)+' of '+forms.length; }
  var prev=stack.querySelector('.prev'), next=stack.querySelector('.next');
  if(prev) prev.addEventListener('click',function(){ show(i-1); });
  if(next) next.addEventListener('click',function(){ show(i+1); });
  show(0);
})();`;

export function renderFile(result) {
  const { verdict: v, complaints } = result;
  const employee = result.employee ?? "Employee";
  const recent = [...complaints].sort((a, b) => (a.ts < b.ts ? 1 : -1));
  const forms = recent.map((c, i) => incident(c, employee).replace('<article class="form">', `<article class="form${i === 0 ? " current" : ""}">`)).join("\n");
  const nav = recent.length > 1
    ? `<div class="stack-nav"><button type="button" class="prev">Previous report</button><span class="stack-count">1 of ${recent.length}</span><button type="button" class="next">Next report</button></div>`
    : "";
  const offenseRows = v.offenses
    .map((o) => `<tr><td class="typed">${esc(o.label)}</td><td class="typed n">${o.count}</td><td class="typed">${esc(o.line)}</td></tr>`)
    .join("");
  const body = `<main class="stage">
<section id="envelope" class="scene" aria-label="Envelope from Human Resources">
  <div class="envelope">
    <div class="env-flap" aria-hidden="true"></div>
    <svg class="env-folds" viewBox="0 0 420 270" preserveAspectRatio="none" aria-hidden="true"><path d="M0 270 L170 150 M420 270 L250 150" /></svg>
    <div class="env-label">
      <p class="env-from">Human Resources</p>
      <p class="env-attn">ATTN: ${esc(employee)}</p>
      <p class="env-conf">Personal &amp; confidential</p>
    </div>
    <div class="env-stamp">Hand delivery</div>
    <div class="env-clasp" aria-hidden="true">
      <span class="btn-top"></span><span class="btn-bottom"></span>
      <svg class="string" viewBox="0 0 40 90"><path d="M20 14 C 4 22, 4 38, 20 46 C 36 54, 36 70, 20 78 C 6 72, 6 56, 20 46 C 34 38, 34 22, 20 14" /></svg>
    </div>
  </div>
  <p class="env-note">You have confidential correspondence from Human Resources.</p>
  <button type="button" id="open" class="env-open">Open envelope</button>
</section>

<section id="desk" class="spread" aria-label="Your personnel file">
  <section class="sheet summary doc d1">
    <header class="form-head">
      <div><p class="org">Employee personnel file</p><h2>Employee conduct summary</h2></div>
      <div class="form-no"><p>Form HR-7</p></div>
    </header>
    <div class="summary-stamp" role="img" aria-label="Standing: ${esc(v.standing)}">${esc(v.standing)}</div>
    <dl class="meta">
      <div><dt class="l">Employee</dt><dd class="typed">${esc(employee)}</dd></div>
      <div><dt class="l">Period reviewed</dt><dd class="typed">${esc(periodText(v.period))}</dd></div>
      <div><dt class="l">Messages reviewed</dt><dd class="typed">${v.promptCount}</dd></div>
    </dl>
    <p class="count typed">HR would have called you ${v.count} ${v.count === 1 ? "time" : "times"}.</p>
    <table class="offenses">
      <thead><tr><th>Offense, most serious first</th><th class="n">Count</th><th>Description</th></tr></thead>
      <tbody>${offenseRows || `<tr><td class="typed" colspan="3">No offenses on file.</td></tr>`}</tbody>
    </table>
  </section>

  <article class="letter doc d2">
  ${letterBody(result)}
  <p class="l-back"><a href="letter.html">Open the letter on its own page</a></p>
  </article>

  <div class="doc d3">${renderSlip(v)}</div>

  <section class="stack doc d4" aria-label="Incident reports">
    <h2 class="reports-title">Incident reports on file (${recent.length})</h2>
    ${nav}
    <div class="pile">${forms || `<p class="empty">No incident reports on file.</p>`}</div>
  </section>
</section>
</main>
<script>${ENVELOPE_SCRIPT}</script>`;
  return page(`Personnel file: ${employee}`, body);
}

export function renderLetter(result) {
  const body = `<main class="desk">
<article class="letter">
  ${letterBody(result)}
  <p class="l-back"><a href="index.html">Back to the personnel file</a></p>
</article>
</main>`;
  return page(result.letter.subject, body);
}
