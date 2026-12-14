// One stylesheet for every page, inlined so each file stands alone. Look: design/LOOK.md.
export const CSS = `
:root{
  --desk:#5F6F68; --kraft:#E6C98E; --kraft-edge:#C7A15A; --paper:#FDFCF8; --green:#2F6B52;
  --ink:#1C1C1C; --pen:#1E3F8F; --stamp:#B3261E; --pink:#F4C6D0; --pink-ink:#7A2E43;
  --print:"Helvetica Neue",Helvetica,Arial,sans-serif;
  --type:"Courier New",Courier,monospace;
  --hand:"Bradley Hand","Segoe Print","Noteworthy","Comic Neue",cursive;
  --serif:"Times New Roman",Times,Georgia,serif;
}
*{box-sizing:border-box}
html{background:var(--desk)}
body{margin:0;color:var(--ink);font:15px/1.45 var(--print)}
a{color:var(--green)}
a:focus-visible,summary:focus-visible{outline:3px solid #F2E27A;outline-offset:2px}
.desk{max-width:860px;margin:0 auto;padding:48px 20px 96px;display:flex;flex-direction:column;gap:40px}
.typed{font-family:var(--type);color:var(--ink)}
.pen{font-family:var(--hand);color:var(--pen);font-size:20px;line-height:1.35;margin:4px 0 0;transform:rotate(-.4deg)}

/* envelope */
.stage{min-height:100vh}
.scene{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:40px 20px}
.envelope{position:relative;width:min(560px,92vw);aspect-ratio:420/270;background:linear-gradient(160deg,#EBD3A0,#DDBD7E);
  border:1px solid var(--kraft-edge);border-radius:4px;box-shadow:0 26px 40px -24px rgba(0,0,0,.7);perspective:1200px;
  transition:transform .8s cubic-bezier(.5,0,.75,0),opacity .8s ease-in}
.env-flap{position:absolute;inset:0 0 auto 0;height:58%;background:linear-gradient(180deg,#E3C68B,#D6B472);
  clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top center;transition:transform .6s cubic-bezier(.3,.7,.3,1);z-index:2;
  filter:drop-shadow(0 2px 1px rgba(0,0,0,.15))}
.env-folds{position:absolute;inset:0;width:100%;height:100%}
.env-folds path{stroke:var(--kraft-edge);stroke-width:1;fill:none;vector-effect:non-scaling-stroke}
.env-label{position:absolute;left:7%;bottom:18%;z-index:1}
.env-label p{margin:0}
.env-from{font:12px var(--type);letter-spacing:.14em;text-transform:uppercase;color:#6b5528}
.env-attn{font:700 clamp(18px,3.6vw,26px)/1.3 var(--type);margin-top:6px!important}
.env-conf{font:12px var(--type);letter-spacing:.06em;text-transform:uppercase;color:#3d3220;margin-top:4px!important}
.env-stamp{position:absolute;right:6%;bottom:9%;z-index:1;border:3px double var(--stamp);color:var(--stamp);padding:6px 14px;
  font:800 clamp(11px,2vw,15px) var(--print);letter-spacing:.06em;text-transform:uppercase;transform:rotate(-8deg);opacity:.85;mix-blend-mode:multiply}
.env-clasp{position:absolute;left:50%;top:44%;width:44px;height:100px;transform:translate(-50%,-50%);z-index:3}
.btn-top,.btn-bottom{position:absolute;left:50%;width:30px;height:30px;margin-left:-15px;border-radius:50%;
  background:radial-gradient(circle at 40% 35%,#cfae6e,#a8843f);box-shadow:0 1px 2px rgba(0,0,0,.35);transition:transform .45s ease}
.btn-top{top:4px}.btn-bottom{bottom:4px}
.btn-top::after,.btn-bottom::after{content:"";position:absolute;inset:12px;border-radius:50%;background:#6b5023}
.string{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.string path{fill:none;stroke:#F3E7CC;stroke-width:3;stroke-linecap:round;stroke-dasharray:260;stroke-dashoffset:0;
  transition:stroke-dashoffset .45s ease-in;filter:drop-shadow(0 1px 0 rgba(0,0,0,.25))}
.env-note{margin:0;color:#F3F1E8;font-size:16px;text-align:center}
.env-open{font:600 15px var(--print);color:#F3F1E8;background:transparent;border:1.5px solid rgba(243,241,232,.7);border-radius:999px;
  padding:10px 26px;cursor:pointer;transition:background .2s,color .2s}
.env-open:hover{background:#F3F1E8;color:var(--desk)}
.env-open:focus-visible{outline:3px solid #F2E27A;outline-offset:3px}
.opening .string path{stroke-dashoffset:260}
.opening .btn-top{transform:rotate(240deg)}
.flap .env-flap{transform:rotateX(180deg);z-index:0}
.flap .env-clasp{opacity:0;transition:opacity .2s}
.out .envelope{transform:translateY(70vh) rotate(5deg);opacity:0}
.out .env-note,.out .env-open{opacity:0;transition:opacity .3s}
.opened .scene{display:none}

/* the desk, once opened */
.spread{max-width:1220px;margin:0 auto;padding:48px 24px 96px;display:grid;gap:36px 40px;
  grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-areas:"summary letter" "stack slip" "stack .";align-items:start}
.js .spread{display:none}
.js.out .spread{display:grid}
.summary{grid-area:summary;position:relative;--r:-.6deg;transform:rotate(var(--r))}
.spread .letter{grid-area:letter;max-width:none;margin:0;padding:44px 48px;font-size:15px;--r:1.1deg;transform:rotate(var(--r))}
.d3{grid-area:slip;--r:-2deg;transform:rotate(var(--r));margin-top:-70px;justify-self:end;position:relative;z-index:2}
.stack{grid-area:stack;--r:.4deg;transform:rotate(var(--r))}
.instant .doc{animation:none!important}
.js.out .doc{animation:rise .95s cubic-bezier(.2,.8,.2,1) both}
.js.out .d2{animation-delay:.12s}.js.out .d3{animation-delay:.24s}.js.out .d4{animation-delay:.36s}
@keyframes rise{from{opacity:0;transform:translateY(55vh) scale(.92) rotate(var(--r))}to{opacity:1;transform:translateY(0) scale(1) rotate(var(--r))}}
.summary-stamp{position:absolute;right:26px;top:96px;max-width:200px;padding:8px 12px;border:4px double var(--stamp);color:var(--stamp);
  font:800 18px/1.05 var(--print);text-transform:uppercase;letter-spacing:.04em;text-align:center;transform:rotate(-9deg);opacity:.86;mix-blend-mode:multiply}
.meta{margin:4px 0 0;display:grid;gap:6px;max-width:56%}
.meta div{display:grid;grid-template-columns:130px 1fr;align-items:baseline;border-bottom:1px solid #c9d8cf;padding-bottom:3px}
.meta dd{margin:0}
.count{font-size:18px;margin:18px 0 0}
.pile{position:relative}
.pile::before,.pile::after{content:"";position:absolute;inset:0;background:var(--paper);border:1px solid #d8d6cc;z-index:-1}
.pile::before{transform:translate(8px,8px) rotate(1.2deg)}
.pile::after{transform:translate(-6px,12px) rotate(-1.4deg)}
.js .pile .form{display:none}
.js .pile .form.current{display:block}
.pile .form + .form{margin-top:28px}
.js .pile .form + .form{margin-top:0}
.stack-nav{display:flex;align-items:center;gap:12px;margin:0 0 14px;color:#F3F1E8;font-size:14px}
.stack-nav button{font:600 13px var(--print);color:#F3F1E8;background:transparent;border:1.5px solid rgba(243,241,232,.6);border-radius:999px;padding:6px 14px;cursor:pointer}
.stack-nav button:hover{background:#F3F1E8;color:var(--desk)}
.stack-nav button:focus-visible{outline:3px solid #F2E27A;outline-offset:2px}
.reports-title{margin:0 0 10px;color:#F3F1E8;font-size:16px;font-weight:600}

/* forms and sheets */
.sheet,.form{background:var(--paper);border:1px solid #d8d6cc;padding:28px 32px;box-shadow:0 10px 22px -16px rgba(0,0,0,.6)}
.form-head{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid var(--green);padding-bottom:10px;margin-bottom:14px;color:var(--green)}
.form-head h2,.form-head h3{margin:0;font-size:22px;font-weight:700;color:var(--green)}
.org{margin:0;font-size:12px;letter-spacing:.06em}
.form-no{text-align:right;font-size:11px}
.form-no p{margin:0}
.form-no .typed{font-size:14px;margin-top:4px}
.fields{display:grid;grid-template-columns:repeat(2,1fr);border-top:1px solid var(--green);border-left:1px solid var(--green)}
.fields .f{border-right:1px solid var(--green);border-bottom:1px solid var(--green);padding:5px 8px;min-height:50px}
.f{display:flex;flex-direction:column;gap:2px}
.f.wide{border:1px solid var(--green);border-top:none;padding:6px 8px 10px}
.fields + .f.wide{border-top:none}
.form > .f.wide:first-of-type{border-top:1px solid var(--green)}
.l{font-size:10.5px;color:var(--green);text-transform:uppercase;letter-spacing:.05em}
.f p{margin:2px 0 0}
.checks{list-style:none;margin:6px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:4px 16px;color:var(--green);font-size:13px}
.checks li{display:flex;gap:8px;align-items:center}
.checks.choice{grid-template-columns:auto auto 1fr;gap:4px 22px}
.box{display:inline-grid;place-items:center;width:15px;height:15px;border:1.5px solid var(--green);font:700 13px/1 var(--type);color:var(--ink);flex:none}
.hr-use{margin-top:14px;background:#E8EFEA;border:1px solid var(--green);padding:8px 10px;display:grid;gap:6px}
.hr-use > .l{margin:0;font-weight:700}
.big{font-size:22px}
.offenses{width:100%;border-collapse:collapse;margin-top:14px}
.offenses th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--green);border-bottom:2px solid var(--green);padding:6px 8px}
.offenses td{border-bottom:1px solid #c9d8cf;padding:8px;vertical-align:top;font-size:14px}
.n{text-align:right;white-space:nowrap}
.empty{color:#F3F1E8}

/* pink slip */
.slip{width:min(420px,100%);background:var(--pink);color:var(--pink-ink);padding:20px 22px 16px;
  border-top:6px dashed rgba(122,46,67,.25);box-shadow:0 10px 20px -14px rgba(0,0,0,.6);font-family:var(--type)}
.slip-head{display:flex;justify-content:space-between;font:11px var(--print);letter-spacing:.04em;opacity:.8}
.slip-standing{margin:12px 0 2px;font:700 24px/1.1 var(--print)}
.slip-count{margin:0 0 10px}
.slip-table{width:100%;border-collapse:collapse;font-size:13px}
.slip-table td{border-bottom:1px solid rgba(122,46,67,.25);padding:3px 0}
.slip-foot{margin:10px 0 0;font:11px var(--print);opacity:.7}

/* letter */
.letter{background:#fff;max-width:680px;margin:0 auto;padding:56px 64px;font:16px/1.6 var(--serif);box-shadow:0 18px 30px -18px rgba(0,0,0,.55)}
.letterhead{border-bottom:1px solid var(--ink);padding-bottom:12px;margin-bottom:28px}
.lh-name{margin:0;font-size:24px;letter-spacing:.04em}
.lh-sub{margin:0;font-size:13px;font-style:italic}
.l-subject{font-weight:700}
.l-sign{margin-top:36px;border-top:1px solid var(--ink);display:inline-block;padding-top:4px}
.l-cc{font-size:13px}
.l-back{margin-top:36px;font:14px var(--print)}

@media (max-width:900px){
  .spread{grid-template-columns:1fr;grid-template-areas:"summary" "letter" "slip" "stack"}
  .d3{margin-top:0;justify-self:start}
  .meta{max-width:none}
  .summary-stamp{position:static;display:inline-block;margin:12px 0 4px}
}
@media (max-width:640px){
  .fields,.checks{grid-template-columns:1fr}
  .sheet,.form{padding:20px 16px}
  .letter{padding:32px 22px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media print{html{background:#fff}.scene{display:none}.js .spread{display:grid}.slip,.sheet,.form{box-shadow:none}}
`;

