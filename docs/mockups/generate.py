#!/usr/bin/env python3
"""Generate the Focus (D) secondary-page mockups from src/data/ds3_quests.json.

Run from the repo root:  python3 docs/mockups/generate.py

All page content is pre-rendered statically from the data, so the mockups show
full information even in viewers that do not execute JavaScript. The embedded
script only re-uses the same data to add interactivity (ticking, filtering,
search); it mirrors the static markup exactly.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SRC = json.loads((ROOT / 'src' / 'data' / 'ds3_quests.json').read_text(encoding='utf-8'))

ICONS = {"reach": "\u25c8", "talk": "\u275f", "collect": "\u229e", "give": "\u270b",
         "buy": "\u00a4", "use": "\u26bf", "kill": "\u2694", "boss": "\u2620",
         "summon": "\u2637", "reload": "\u21bb", "choice": "\u2648", "checkpoint": "\u2691",
         "reward": "\u2618", "info": "\u2139", "ending": "\u2605"}
TYPE_LABEL = {"reach": "Travel", "talk": "Talk", "collect": "Collect", "give": "Give",
              "buy": "Buy", "use": "Use", "kill": "Kill", "boss": "Boss",
              "summon": "Summon", "reload": "Reload", "choice": "Choose",
              "checkpoint": "Checkpoint", "reward": "Reward", "info": "Info", "ending": "Ending"}


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;')


# ---------------------------------------------------------------- data prep
charname = {c['id']: c['name'] for c in SRC['characters']}
conf_by_id = {c['id']: c for c in SRC['conflicts']}
quest_by_id = {q['id']: q for q in SRC['quests']}
step_by_id = {s['id']: s for s in SRC['steps']}
steps_by_quest = {}
for s in SRC['steps']:
    steps_by_quest.setdefault(s['quest'], []).append(s)
for a in steps_by_quest.values():
    a.sort(key=lambda s: s['order'])

DATA = {
    'quests': [{'id': q['id'], 'title': q['title'], 'cat': q['category'], 'sum': q.get('summary'),
                'chars': q.get('characters') or [], 'opt': bool(q.get('optional')),
                'cf': q.get('conflicts') or []} for q in SRC['quests']],
    'steps': [{'id': s['id'], 'q': s['quest'], 'o': s['order'], 't': s['type'],
               'c': s.get('character'), 'x': s.get('text'), 'n': s.get('count'),
               'w': s.get('warning'), 'r': s.get('reward'), 'cf': s.get('conflicts') or [],
               'boss': (s.get('boss') or {}).get('name'), 'dl': s.get('deadline'),
               'conf': s.get('confidence'), 'rt': s.get('route'),
               'rq': s.get('requires') or []} for s in SRC['steps']],
    'conflicts': SRC['conflicts'],
    'endings': SRC['endings'],
    'routes': SRC['route_groups'],
    'severities': SRC['meta']['severities'],
    'sources': SRC['meta'].get('sources') or [],
    'notes': SRC['meta'].get('notes') or [],
    'chars': charname,
}
DATA_JSON = json.dumps(DATA, ensure_ascii=False, separators=(',', ':'))
N_STEPS = len(SRC['steps'])

# ---------------------------------------------------------------- shared css
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600&'
         'family=Cinzel+Decorative:wght@500;600&family=Cormorant+Garamond:ital,wght@0,400;0,500;'
         '0,600;1,400;1,500&display=swap" rel="stylesheet">')

SHARED_CSS = """
:root{
  --bg:#0d1a2e; --paper:#e7edf3; --paper2:#f3f7fa;
  --edge:#8ba4b8; --edge2:#4a6478;
  --ink:#1a2836; --muted:#3e5568; --faint:#63788c;
  --pg-ink:#dce8f2; --pg-muted:#a4bccd; --pg-faint:#7c94a8;
  --pg-gold:#9fc9e4; --pg-ember:#5fa8d0;
  --gold:#2e5a7a; --ember:#3e789c; --amber:#8a6414;
  --red:#8a3a3a; --missable:#a87e2e; --exclusive:#6a4e8a; --warning:#3e6a96; --ok:#4e7050;
  --shadow:rgba(4,10,18,.65);
  --hairline:rgba(126,148,168,.22);
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--pg-ink);font:500 21px/1.7 'Cormorant Garamond',Georgia,serif;min-height:100vh;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 0.55 0 0 0 0 0.68 0 0 0 0 0.82 0 0 0 0.07 0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23g)'/%3E%3C/svg%3E"),
    linear-gradient(180deg,#1e3552 0%,#162943 30%,#0d1a2e 62%,#070e1a 100%),
    radial-gradient(1400px 900px at 50% 115%,rgba(0,0,0,.5),transparent 70%)}
button{font:inherit;color:inherit}
a{color:var(--pg-gold)}

.layout{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:100vh}
.side{position:sticky;top:0;height:100vh;padding:26px 20px;border-right:1px solid var(--hairline);display:flex;flex-direction:column;gap:22px}
.center{padding:26px 34px 90px;display:flex;flex-direction:column;align-items:center}

.brand{font-family:'Cinzel',Georgia,serif;letter-spacing:.3em;color:var(--pg-gold);font-size:.95rem;text-transform:uppercase;line-height:1.5}
.brand small{display:block;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;letter-spacing:.05em;text-transform:none;color:var(--pg-faint);font-size:.95rem;font-weight:400}
.side nav{display:flex;flex-direction:column;gap:2px}
.side nav a{color:var(--pg-faint);font-size:.92rem;text-decoration:none;padding:11px 10px;letter-spacing:.16em;text-transform:uppercase;font-family:'Cinzel',Georgia,serif;border-left:2px solid transparent;transition:color .2s,border-color .2s}
.side nav a:hover{color:var(--pg-ink)}
.side nav a.active{color:var(--pg-gold);border-left-color:var(--pg-gold)}
.side .spacer{flex:1}
.side-progress .row{display:flex;justify-content:space-between;font-size:.72rem;color:var(--pg-faint);letter-spacing:.24em;margin-bottom:6px;text-transform:uppercase;font-family:'Cinzel',Georgia,serif}
.side-progress .bar{height:3px;background:rgba(0,0,0,.45);overflow:hidden}
.side-progress .fill{height:100%;background:linear-gradient(90deg,var(--pg-gold),var(--pg-ember));transition:width .6s}

.page-head{text-align:center;margin:14px 0 26px;max-width:760px;width:100%}
.page-head .kicker{font-family:'Cinzel',Georgia,serif;font-size:.8rem;letter-spacing:.42em;text-transform:uppercase;color:var(--pg-faint)}
.page-head h1{margin:10px 0 6px;font-weight:600;font-family:'Cinzel Decorative','Cinzel',Georgia,serif;letter-spacing:.1em;font-size:2.2rem;color:var(--pg-ink);text-transform:uppercase}
.page-head .rule{width:200px;height:1px;margin:12px auto;background:linear-gradient(90deg,transparent,var(--pg-faint),transparent);position:relative}
.page-head .rule::after{content:"\\25C6";position:absolute;left:50%;top:-7px;transform:translateX(-50%);color:var(--pg-gold);font-size:.55rem;padding:0 8px}
.page-head .note{color:var(--pg-muted);font-size:1.15rem;font-style:italic;margin:0}

.panel{background:linear-gradient(170deg,var(--paper2),var(--paper) 60%,color-mix(in srgb,var(--paper) 88%,#4a6478));border:1px solid var(--edge);padding:26px 28px;position:relative;color:var(--ink);
  box-shadow:0 3px 10px var(--shadow),0 12px 32px var(--shadow),inset 0 0 60px rgba(74,100,120,.10)}
.panel::before{content:"";position:absolute;inset:6px;pointer-events:none;background:
  linear-gradient(var(--edge2),var(--edge2)) left top/24px 2px,
  linear-gradient(var(--edge2),var(--edge2)) left top/2px 24px,
  linear-gradient(var(--edge2),var(--edge2)) right top/24px 2px,
  linear-gradient(var(--edge2),var(--edge2)) right top/2px 24px,
  linear-gradient(var(--edge2),var(--edge2)) left bottom/24px 2px,
  linear-gradient(var(--edge2),var(--edge2)) left bottom/2px 24px,
  linear-gradient(var(--edge2),var(--edge2)) right bottom/24px 2px,
  linear-gradient(var(--edge2),var(--edge2)) right bottom/2px 24px;
  background-repeat:no-repeat}
.panel::after{content:"";position:absolute;inset:13px;border:1px solid color-mix(in srgb,var(--edge2) 40%,transparent);pointer-events:none}

.chip{font-family:'Cinzel',Georgia,serif;font-size:.74rem;letter-spacing:.22em;text-transform:uppercase;border:none;padding:6px 13px;cursor:pointer;color:#f4ecd8}
.chip-fatal{background:var(--red)}.chip-missable{background:var(--missable)}.chip-exclusive{background:var(--exclusive)}.chip-warning{background:var(--warning)}

.badge{display:inline-block;font-family:'Cinzel',Georgia,serif;font-size:.68rem;letter-spacing:.18em;text-transform:uppercase;border:1px solid var(--edge2);color:var(--muted);padding:3px 10px;background:rgba(255,255,255,.4)}
.badge.gold{color:var(--gold);border-color:var(--gold)}

.footer{margin-top:50px;padding-top:16px;border-top:1px solid var(--hairline);font-size:.95rem;color:var(--pg-faint);text-align:center;letter-spacing:.06em;width:100%;max-width:620px}
.footer a{color:var(--pg-muted)}

@keyframes fadein{from{opacity:0}to{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}

@media(max-width:1150px){
  .layout{grid-template-columns:1fr}
  .side{position:static;height:auto;flex-direction:row;align-items:center;flex-wrap:wrap;border-right:none;border-bottom:1px solid var(--hairline);padding:14px 18px;gap:14px}
  .side nav{flex-direction:row;flex-wrap:wrap}
  .side nav a{padding:8px 10px;border-left:none;border-bottom:2px solid transparent}
  .side nav a.active{border-bottom-color:var(--pg-gold)}
  .side .spacer,.side-progress{display:none}
  .center{padding:18px 16px 70px}
}
"""

PROG_LIB = """
const KEY = 'ds3-mockup-d-progress'; // shared with the timeline mockup
let done = new Set(), counters = {};
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); done = new Set(s.done || []); counters = s.counters || {}; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ done: [...done], counters, known: [] })); } catch (e) {} }
function isDone(s) { return s.n ? (counters[s.id] || 0) >= s.n : done.has(s.id); }
function journey(){
  const gdone = D.steps.filter(isDone).length;
  document.getElementById('gamePct').textContent = gdone + ' / ' + D.steps.length;
  document.getElementById('gameFill').style.width = (100 * gdone / D.steps.length) + '%';
}
"""

NAV = [('Timeline', 'mockup-d-focus.html'), ('Quests', 'mockup-d-quests.html'),
       ('Endings', 'mockup-d-endings.html'), ('Conflicts', 'mockup-d-conflicts.html'),
       ('Settings', 'mockup-d-settings.html')]


def shell(doc_title, active, kicker, title, note, page_css, body, page_js):
    nav = ''.join(
        ('<a href="%s" class="active" aria-current="page">%s</a>' % (h, n)) if n == active
        else ('<a href="%s">%s</a>' % (h, n))
        for n, h in NAV)
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{FONTS}
<title>{doc_title} \u00b7 DS3 Quest Timeline</title>
<style>{SHARED_CSS}{page_css}</style></head><body>
<div class="layout">
  <aside class="side">
    <div class="brand">DS3 Timeline<small>Side Quests \u00b7 v1.0.0</small></div>
    <nav aria-label="Main">{nav}</nav>
    <div class="spacer"></div>
    <div class="side-progress"><div class="row"><span>Journey</span><span id="gamePct">0 / {N_STEPS}</span></div><div class="bar"><div class="fill" id="gameFill" style="width:0%"></div></div></div>
  </aside>
  <main class="center">
    <div class="page-head">
      <span class="kicker">{kicker}</span>
      <h1>{title}</h1>
      <div class="rule"></div>
      <p class="note">{note}</p>
    </div>
{body}
    <footer class="footer">Dark Souls III \u2014 Side Quest Timeline \u00b7 data v1.0.0 \u00b7 <a href="mockup-d-conflicts.html">Conflicts</a></footer>
  </main>
</div>
<script>
const D = /*__DATA__*/;
const ICONS = {json.dumps(ICONS, ensure_ascii=False)};
const TYPE_LABEL = {json.dumps(TYPE_LABEL, ensure_ascii=False)};
function esc(s){{return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}}
{PROG_LIB}
{page_js}
</script></body></html>"""


def write(name, html):
    html = html.replace('/*__DATA__*/', DATA_JSON)
    (HERE / name).write_text(html, encoding='utf-8')
    print('wrote', name)


# ================================================================ QUESTS PAGE
QUESTS_CSS = """
.qwrap{display:grid;grid-template-columns:330px minmax(0,1fr);gap:24px;width:100%;max-width:1060px;align-items:start}
.qlist{display:flex;flex-direction:column;gap:20px;animation:rise .5s ease}
.filters .fh{font-family:'Cinzel',Georgia,serif;font-size:.78rem;letter-spacing:.3em;text-transform:uppercase;color:var(--pg-muted);margin:0 0 10px}
.fchips{display:flex;flex-wrap:wrap;gap:8px}
.fchip{font-family:'Cormorant Garamond',Georgia,serif;font-size:.95rem;background:transparent;border:1px solid var(--hairline);color:var(--pg-muted);padding:6px 14px;cursor:pointer;letter-spacing:.04em;transition:all .2s}
.fchip:hover{border-color:var(--pg-gold);color:var(--pg-ink)}
.fchip.on{background:rgba(95,168,208,.18);border-color:var(--pg-ember);color:var(--pg-ink)}
.qgroup .qh{font-family:'Cinzel',Georgia,serif;font-size:.78rem;letter-spacing:.3em;text-transform:uppercase;color:var(--pg-faint);margin:0 0 8px;padding-bottom:6px;border-bottom:1px solid var(--hairline)}
.qitem{display:flex;flex-direction:column;gap:5px;width:100%;text-align:left;background:transparent;border:none;border-left:2px solid var(--hairline);padding:11px 14px;cursor:pointer;transition:all .2s}
.qitem:hover{border-left-color:var(--pg-gold)}
.qitem.active{border-left-color:var(--pg-gold);background:rgba(95,168,208,.12)}
.qitem .qt{color:var(--pg-ink);font-size:1.1rem;font-weight:600}
.qitem .qmeta{display:flex;align-items:center;gap:10px;color:var(--pg-faint);font-size:.92rem}
.qitem .bar{flex:1;height:2px;background:rgba(0,0,0,.45);overflow:hidden}
.qitem .fill{height:100%;background:var(--pg-gold);transition:width .5s}
.qitem .opt{color:var(--pg-gold);font-style:italic}
.qdetail{animation:rise .4s ease}
.qd-head h2{font-family:'Cinzel Decorative','Cinzel',Georgia,serif;font-size:1.6rem;letter-spacing:.08em;text-transform:uppercase;margin:0 0 4px;color:var(--ink)}
.qd-head .sum{color:var(--muted);font-size:1.15rem;font-style:italic;margin:6px 0 0}
.qd-prog{display:flex;align-items:center;gap:14px;margin:18px 0 6px;color:var(--muted);letter-spacing:.14em;font-family:'Cinzel',Georgia,serif;font-size:.85rem;text-transform:uppercase}
.qd-prog .bar{flex:1;height:3px;background:rgba(74,100,120,.3);overflow:hidden}
.qd-prog .fill{height:100%;background:linear-gradient(90deg,var(--gold),var(--ember));transition:width .5s}
.steps{margin-top:14px}
.step-row{display:grid;grid-template-columns:52px minmax(0,1fr);gap:16px;padding:14px 0;border-top:1px solid var(--edge);align-items:start;position:relative;z-index:1}
.step-row:first-child{border-top:none}
.step-row.boss .stext{font-size:1.25rem;font-weight:600}
.step-row.isdone .stext{color:var(--faint);text-decoration:line-through;text-decoration-color:var(--edge2)}
.step-row.isdone .sic{color:var(--faint)}
.cbtn{width:44px;height:44px;border-radius:50%;border:2px solid var(--ember);background:rgba(255,255,255,.45);color:var(--ember);font-size:1.25rem;cursor:pointer;transition:all .2s;margin-top:2px}
.cbtn:hover{background:rgba(80,130,165,.14);border-color:var(--ink);color:var(--ink)}
.cbtn.checked{background:var(--ok);border-color:var(--ok);color:#f4ecd8}
.cbtn.bossc{border-color:var(--gold);color:var(--gold)}
.sic{color:var(--ember);margin-right:8px}
.smeta{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.scount{display:inline-flex;align-items:center;gap:12px;margin-top:8px}
.scount button{width:44px;height:44px;border-radius:50%;border:1px solid var(--edge2);background:rgba(255,255,255,.5);color:var(--gold);font-size:1.2rem;cursor:pointer}
.scount button:hover{border-color:var(--ink);color:var(--ink)}
.scount output{font-size:1.3rem;color:var(--ink);font-family:'Cinzel',Georgia,serif}
.swarn{color:var(--amber);font-size:1.02rem;margin:6px 0 0}
.confpanel{margin-top:14px;border-top:1px solid var(--edge);padding-top:14px;display:grid;gap:8px;animation:fadein .35s ease;position:relative;z-index:1}
.confpanel p{margin:0;font-size:1.05rem;color:var(--muted)}
.confpanel .t{color:var(--ink);font-size:1.15rem}
@media(max-width:900px){.qwrap{grid-template-columns:1fr}}
"""

DEFAULT_QUEST = 'yoel_yuria'


def quest_list_html():
    out = []
    for cat, label in [('main', 'Main path'), ('npc', 'NPC quests'), ('dlc', 'DLC')]:
        qs = [q for q in DATA['quests'] if q['cat'] == cat]
        if not qs:
            continue
        items = []
        for q in qs:
            total = len(steps_by_quest.get(q['id'], []))
            opt = '<span class="opt">optional</span>' if q['opt'] else ''
            active = ' active' if q['id'] == DEFAULT_QUEST else ''
            items.append(
                '<button class="qitem' + active + '" data-q="' + q['id'] + '">'
                '<span class="qt">' + esc(q['title']) + '</span>'
                '<span class="qmeta"><span>0 / ' + str(total) + '</span>'
                '<span class="bar"><span class="fill" style="display:block;width:0%"></span></span>'
                + opt + '</span></button>')
        out.append('<section class="qgroup"><h3 class="qh">' + label + '</h3>'
                   + ''.join(items) + '</section>')
    return ''.join(out)


def quest_chips_html():
    order = []
    for q in DATA['quests']:
        for c in q['chars']:
            if c not in order:
                order.append(c)
    html = '<button class="fchip on" data-ch="">Everyone</button>'
    for c in order:
        html += '<button class="fchip" data-ch="' + c + '">' + esc(charname[c]) + '</button>'
    return html


def step_row_html(s):
    badges = []
    if s.get('boss'):
        badges.append('<span class="badge gold">' + esc(s['boss']) + '</span>')
    if s.get('character'):
        badges.append('<span class="badge">' + esc(charname[s['character']]) + '</span>')
    if s.get('reward'):
        badges.append('<span class="badge">\u2726 reward</span>')
    if s.get('confidence'):
        badges.append('<span class="badge">unverified detail</span>')
    bd = ''.join(badges)
    counter = ''
    if s.get('count'):
        ctrl = ''
        counter = ('<span class="scount"><button data-bump="' + s['id'] + ':-1" aria-label="Decrease">'
                   '\u2212</button><output>0 / ' + str(s['count']) + '</output>'
                   '<button data-bump="' + s['id'] + ':1" aria-label="Increase">+</button></span>')
    else:
        bossc = ' bossc' if s['type'] == 'boss' else ''
        ctrl = ('<button class="cbtn' + bossc + '" data-done="' + s['id']
                + '" aria-label="Complete this step"></button>')
    inner = ('<div><span class="sic">' + ICONS[s['type']] + '</span><span class="stext">'
             + esc(s['text']) + '</span>')
    if bd:
        inner += '<div class="smeta">' + bd + '</div>'
    if s.get('warning'):
        inner += '<p class="swarn">\u26a0 ' + esc(s['warning']) + '</p>'
    if s.get('deadline'):
        tgt = step_by_id[s['deadline']['before']]['text']
        inner += ('<p class="swarn">\u23f3 Do before \u201c' + esc(tgt) + '\u201d \u2014 '
                  + esc(s['deadline']['reason']) + '</p>')
    inner += counter + '</div>'
    boss = ' boss' if s['type'] == 'boss' else ''
    return '<div class="step-row' + boss + '"><div>' + ctrl + '</div>' + inner + '</div>'


def quest_detail_html(qid):
    q = quest_by_id[qid]
    st = steps_by_quest.get(qid, [])
    conf_html = ''
    for cid in q.get('conflicts') or []:
        c = conf_by_id.get(cid)
        if c:
            conf_html += ('<button class="chip chip-' + c['severity'] + '" data-conf="' + c['id']
                         + '">' + c['severity'] + '</button>')
    conf_block = ('<div class="smeta" style="margin-top:4px">' + conf_html
                  + '<div class="confpanel" id="confpanel" hidden></div></div>') if conf_html else ''
    opt = '<span>optional</span>' if q.get('optional') else ''
    return ('<div class="panel qdetail"><div class="qd-head"><h2>' + esc(q['title']) + '</h2>'
            '<p class="sum">' + esc(q.get('summary') or '') + '</p></div>'
            '<div class="qd-prog"><span>0 / ' + str(len(st)) + ' steps</span>'
            '<span class="bar"><span class="fill" style="display:block;width:0%"></span></span>'
            + opt + '</div>' + conf_block
            + '<div class="steps">' + ''.join(step_row_html(s) for s in st) + '</div></div>')


QUESTS_JS = """
const stepById = {}; D.steps.forEach(s => stepById[s.id] = s);
const stepsByQuest = {};
D.steps.forEach(s => { (stepsByQuest[s.q] = stepsByQuest[s.q] || []).push(s); });
Object.values(stepsByQuest).forEach(a => a.sort((x, y) => x.o - y.o));
let sel = '""" + DEFAULT_QUEST + """', charFilter = null;
function questProgress(q) {
  const st = stepsByQuest[q.id] || [];
  return { done: st.filter(isDone).length, total: st.length };
}
function stepRow(s) {
  const d = isDone(s);
  const badges = [
    s.boss ? '<span class="badge gold">' + esc(s.boss) + '</span>' : '',
    s.c ? '<span class="badge">' + esc(D.chars[s.c] || s.c) + '</span>' : '',
    s.r ? '<span class="badge">\\u2726 reward</span>' : '',
    s.conf ? '<span class="badge">unverified detail</span>' : ''
  ].filter(Boolean).join('');
  let counter = '';
  let ctrl = '';
  if (s.n) {
    counter = '<span class="scount"><button data-bump="' + s.id + ':-1" aria-label="Decrease">\\u2212</button><output>' + (counters[s.id] || 0) + ' / ' + s.n + '</output><button data-bump="' + s.id + ':1" aria-label="Increase">+</button></span>';
  } else {
    ctrl = '<button class="cbtn' + (s.t === 'boss' ? ' bossc' : '') + (d ? ' checked' : '') + '" data-done="' + s.id + '" aria-label="Complete this step">' + (d ? '\\u2713' : '') + '</button>';
  }
  let inner = '<div><span class="sic">' + ICONS[s.t] + '</span><span class="stext">' + esc(s.x) + '</span>';
  if (badges) inner += '<div class="smeta">' + badges + '</div>';
  if (s.w) inner += '<p class="swarn">\\u26a0 ' + esc(s.w) + '</p>';
  if (s.dl) inner += '<p class="swarn">\\u23f3 Do before \\u201c' + esc((stepById[s.dl.before] || {}).x || s.dl.before) + '\\u201d \\u2014 ' + esc(s.dl.reason) + '</p>';
  inner += counter + '</div>';
  return '<div class="step-row' + (s.t === 'boss' ? ' boss' : '') + (d ? ' isdone' : '') + '"><div>' + counter + '</div>' + inner + '</div>';
}
function renderList() {
  const groups = [['main', 'Main path'], ['npc', 'NPC quests'], ['dlc', 'DLC']];
  document.getElementById('qlist').innerHTML = groups.map(([cat, label]) => {
    const qs = D.quests.filter(q => q.cat === cat && (!charFilter || q.chars.includes(charFilter)));
    if (!qs.length) return '';
    return '<section class="qgroup"><h3 class="qh">' + label + '</h3>' + qs.map(q => {
      const p = questProgress(q);
      return '<button class="qitem' + (sel === q.id ? ' active' : '') + '" data-q="' + q.id + '">' +
        '<span class="qt">' + esc(q.title) + '</span>' +
        '<span class="qmeta"><span>' + p.done + ' / ' + p.total + '</span><span class="bar"><span class="fill" style="display:block;width:' + (p.total ? 100 * p.done / p.total : 0) + '%"></span></span>' +
        (q.opt ? '<span class="opt">optional</span>' : '') + '</span></button>';
    }).join('') + '</section>';
  }).join('');
}
function renderChips() {
  const chars = [...new Set(D.quests.flatMap(q => q.chars))];
  document.getElementById('fchips').innerHTML =
    '<button class="fchip' + (charFilter ? '' : ' on') + '" data-ch="">Everyone</button>' +
    chars.map(c => '<button class="fchip' + (charFilter === c ? ' on' : '') + '" data-ch="' + c + '">' + esc(D.chars[c] || c) + '</button>').join('');
}
function renderDetail() {
  const host = document.getElementById('qdetail');
  const q = D.quests.find(x => x.id === sel);
  if (!q) { host.innerHTML = ''; return; }
  const st = stepsByQuest[q.id] || [];
  const p = questProgress(q);
  const confHtml = (q.cf || []).map(id => {
    const c = D.conflicts.find(x => x.id === id);
    return c ? '<button class="chip chip-' + c.severity + '" data-conf="' + c.id + '">' + c.severity + '</button>' : '';
  }).join('');
  host.innerHTML = '<div class="panel qdetail"><div class="qd-head">' +
    '<h2>' + esc(q.title) + '</h2>' +
    '<p class="sum">' + esc(q.sum || '') + '</p></div>' +
    '<div class="qd-prog"><span>' + p.done + ' / ' + p.total + ' steps</span><span class="bar"><span class="fill" style="display:block;width:' + (p.total ? 100 * p.done / p.total : 0) + '%"></span></span>' +
    (q.opt ? '<span>optional</span>' : '') + '</div>' +
    (confHtml ? '<div class="smeta" style="margin-top:4px">' + confHtml + '<div class="confpanel" id="confpanel" hidden></div></div>' : '') +
    '<div class="steps">' + st.map(stepRow).join('') + '</div></div>';
}
function openConf(id) {
  const host = document.getElementById('confpanel');
  if (!host) return;
  const c = D.conflicts.find(x => x.id === id);
  if (!host.hidden && host.dataset.cur === id) { host.hidden = true; return; }
  host.dataset.cur = id;
  host.innerHTML = '<p class="t"><strong>' + esc(c.title) + '</strong></p><p>' + esc(c.description) + '</p><p><strong>Resolution:</strong> ' + esc(c.resolution) + '</p>' +
    (c.confidence ? '<p style="font-style:italic">Unverified detail (' + c.confidence + ' confidence).</p>' : '');
  host.hidden = false;
}
function selectQuest(id) {
  sel = id; try { history.replaceState(null, '', '#' + (id || '')); } catch (e) {}
  renderList(); renderDetail(); journey();
}
document.addEventListener('click', (e) => {
  const qi = e.target.closest('.qitem');
  if (qi) return selectQuest(qi.dataset.q);
  const fc = e.target.closest('.fchip');
  if (fc) { charFilter = fc.dataset.ch || null; renderChips(); renderList(); return; }
  const dn = e.target.closest('[data-done]');
  if (dn) { if (done.has(dn.dataset.done)) done.delete(dn.dataset.done); else done.add(dn.dataset.done); save(); renderDetail(); renderList(); journey(); return; }
  const bp = e.target.closest('[data-bump]');
  if (bp) { const parts = bp.dataset.bump.split(':'); const id = parts[0]; const s = stepById[id]; counters[id] = Math.max(0, Math.min(s.n, (counters[id] || 0) + Number(parts[1]))); save(); renderDetail(); renderList(); journey(); return; }
  const cf = e.target.closest('[data-conf]');
  if (cf) return openConf(cf.dataset.conf);
});
try {
  const initial = decodeURIComponent(location.hash.slice(1));
  if (D.quests.some(q => q.id === initial)) sel = initial;
  renderChips(); renderList(); renderDetail(); journey();
} catch (e) { /* static content stands */ }
"""

QUESTS_BODY = """
    <div class="qwrap">
      <aside class="qlist" aria-label="Quests">
        <div class="filters"><h3 class="fh">Filter by character</h3><div class="fchips" id="fchips">""" + quest_chips_html() + """</div></div>
        <div id="qlist">""" + quest_list_html() + """</div>
      </aside>
      <section id="qdetail" aria-live="polite">""" + quest_detail_html(DEFAULT_QUEST) + """</section>
    </div>"""


# =============================================================== ENDINGS PAGE
ENDINGS_CSS = """
.ewrap{display:grid;gap:24px;width:100%;max-width:1060px}
.routepick{display:flex;flex-direction:column;gap:8px;margin:0 auto 26px;max-width:680px;text-align:center}
.routepick .rh{font-family:'Cinzel',Georgia,serif;font-size:.85rem;letter-spacing:.3em;text-transform:uppercase;color:var(--pg-muted)}
.routepick .opts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.rbtn{background:transparent;border:1px solid var(--hairline);color:var(--pg-muted);padding:10px 20px;cursor:pointer;font-family:'Cinzel',Georgia,serif;font-size:.8rem;letter-spacing:.16em;text-transform:uppercase;transition:all .2s}
.rbtn:hover{border-color:var(--pg-gold);color:var(--pg-ink)}
.rbtn.on{background:rgba(95,168,208,.18);border-color:var(--pg-ember);color:var(--pg-ink)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(430px,1fr));gap:24px;animation:rise .5s ease}
.ecard .ehead{display:flex;align-items:baseline;gap:14px;margin-bottom:2px;position:relative;z-index:1}
.ecard .ehead .star{color:var(--gold);font-size:1.4rem}
.ecard .elabel{font-family:'Cinzel',Georgia,serif;font-size:.8rem;letter-spacing:.3em;text-transform:uppercase;color:var(--gold)}
.ecard h2{font-family:'Cinzel Decorative','Cinzel',Georgia,serif;font-size:1.45rem;letter-spacing:.06em;text-transform:uppercase;margin:2px 0 8px;color:var(--ink);position:relative;z-index:1}
.ecard .req{color:var(--muted);font-size:1.08rem;font-style:italic;margin:0 0 14px;position:relative;z-index:1}
.ecard .blocked{border:1px solid var(--red);background:rgba(138,58,58,.12);color:#c46a6a;padding:12px 16px;margin:0 0 14px;font-size:1.05rem;position:relative;z-index:1}
.ecard .chips{margin:0 0 14px;position:relative;z-index:1;display:flex;gap:8px;flex-wrap:wrap}
.ecard .cprog{display:flex;align-items:center;gap:12px;margin:0 0 10px;color:var(--muted);font-family:'Cinzel',Georgia,serif;font-size:.8rem;letter-spacing:.18em;text-transform:uppercase;position:relative;z-index:1}
.ecard .cbar{flex:1;height:2px;background:rgba(74,100,120,.3);overflow:hidden}
.ecard .cfill{height:100%;background:var(--gold);transition:width .5s}
.cklist .row{display:flex;gap:12px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--edge);position:relative;z-index:1}
.cklist .row:first-child{border-top:none}
.cklist .box{width:24px;height:24px;border:1.5px solid var(--ember);border-radius:50%;flex:none;margin-top:4px;cursor:pointer;background:transparent;color:transparent;font-size:.8rem;line-height:1;padding:0}
.cklist .row.done .box{background:var(--ok);border-color:var(--ok);color:#f4ecd8}
.cklist .row.done .txt{color:var(--faint);text-decoration:line-through;text-decoration-color:var(--edge2)}
.cklist .txt{color:var(--ink);font-size:1.02rem}
.cklist .route-note{color:var(--faint);font-style:italic;padding:8px 0;border-top:1px dashed var(--edge);position:relative;z-index:1;margin:0}
.confpanel{margin-top:12px;border-top:1px solid var(--edge);padding-top:12px;display:grid;gap:8px;animation:fadein .35s ease;position:relative;z-index:1}
.confpanel p{margin:0;font-size:1rem;color:var(--muted)}
.confpanel .t{color:var(--ink);font-size:1.1rem}
@media(max-width:520px){.cards{grid-template-columns:1fr}}
"""


def ending_chain(e, anri=None):
    seen, out, stack = set(), [], list(e['steps'])
    while stack:
        i = stack.pop()
        if i in seen:
            continue
        seen.add(i)
        s = step_by_id[i]
        rt = s.get('route')
        if rt and rt.startswith('anri_route') and rt != anri:
            continue
        out.append(s)
        stack.extend(s.get('requires') or [])
    return out


def ending_card_html(e, anri=None):
    ck = ending_chain(e, anri)
    direct = set(e['steps'])
    rest = sorted([s for s in ck if s['quest'] != 'main_path' or s['id'] in direct],
                  key=lambda s: (0 if s['id'] in direct else 1, s['order']))
    main_n = len([s for s in ck if s['quest'] == 'main_path'])
    rows = ''.join(
        '<div class="row"><button class="box" data-done="' + s['id']
        + '" aria-label="Toggle step">\u2713</button><span class="txt">' + esc(s['text'])
        + '</span></div>' for s in rest)
    note = ''
    if main_n:
        note = ('<p class="route-note">\u2026plus ' + str(main_n)
                + ' main-path steps through the Soul of Cinder \u2014 tracked on the timeline.</p>')
    if e['id'] == 'ending_d' and not anri:
        note += ('<p class="route-note">Route not chosen yet \u2014 Anri\u2019s steps appear '
                 'once you pick her route above.</p>')
    blocked = ''
    if anri and anri in (e.get('excludes') or []):
        blocked = ('<p class="blocked">\u26a0 Unavailable with your current routes \u2014 Anri\u2019s '
                   'route is set to \u201cRoute 2: kill Aldrich together\u201d. Switch to Route 1: '
                   'marry Anri to reach this ending.</p>')
    chips = ''
    for cid in e.get('conflicts') or []:
        c = conf_by_id.get(cid)
        if c:
            chips += ('<button class="chip chip-' + c['severity'] + '" data-conf="' + c['id']
                      + '" aria-expanded="false">' + c['severity'] + '</button>')
    return ('<article class="panel ecard" data-ending="' + e['id'] + '">'
            '<div class="ehead"><span class="star">\u2605</span><span class="elabel">'
            + esc(e['label']) + '</span></div>'
            '<h2>' + esc(e['name']) + '</h2><p class="req">' + esc(e['requirements']) + '</p>'
            + blocked
            + (('<div class="chips">' + chips + '</div>') if chips else '')
            + '<div class="cprog"><span>0 / ' + str(len(rest)) + '</span><span class="cbar">'
              '<span class="cfill" style="display:block;width:0%"></span></span></div>'
            + '<div class="cklist">' + rows + note + '</div></article>')


def endings_cards_html():
    return ''.join(ending_card_html(e) for e in DATA['endings'])


def route_pick_html():
    return ('<button class="rbtn on" data-r="">Not chosen</button>'
            '<button class="rbtn" data-r="anri_route_1">Route 1 \u2014 marry Anri</button>'
            '<button class="rbtn" data-r="anri_route_2">Route 2 \u2014 kill Aldrich together</button>')


ENDINGS_JS = """
const stepById = {}; D.steps.forEach(s => stepById[s.id] = s);
let anriRoute = null, openConfId = null;
try { anriRoute = JSON.parse(localStorage.getItem('ds3-mockup-d-anri') || 'null'); } catch (e) {}
function saveRoute() { try { localStorage.setItem('ds3-mockup-d-anri', JSON.stringify(anriRoute)); } catch (e) {} }
function visible(s) {
  if (!s.rt || !s.rt.startsWith('anri_route')) return true;
  return anriRoute && s.rt === anriRoute;
}
function checklist(e) {
  const out = [], seen = new Set(), stack = [...e.steps];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue; seen.add(id);
    const s = stepById[id];
    if (!s || !visible(s)) continue;
    out.push(s);
    (s.rq || []).forEach(r => stack.push(r));
  }
  const direct = new Set(e.steps);
  const rest = out.filter(s => s.q !== 'main_path' || direct.has(s.id));
  const mainN = out.length - rest.length;
  return { rest, mainN };
}
function render() {
  const pick = document.getElementById('anriPick');
  pick.innerHTML = ['<button class="rbtn' + (anriRoute === null ? ' on' : '') + '" data-r="">Not chosen</button>',
    '<button class="rbtn' + (anriRoute === 'anri_route_1' ? ' on' : '') + '" data-r="anri_route_1">Route 1 \\u2014 marry Anri</button>',
    '<button class="rbtn' + (anriRoute === 'anri_route_2' ? ' on' : '') + '" data-r="anri_route_2">Route 2 \\u2014 kill Aldrich together</button>'].join('');
  document.getElementById('ecards').innerHTML = D.endings.map(e => {
    const blocked = (e.excludes || []).includes(anriRoute);
    const ck = checklist(e);
    const direct = new Set(e.steps);
    const sorted = ck.rest.slice().sort((a, b) => ((direct.has(a.id) ? 0 : 1) - (direct.has(b.id) ? 0 : 1)) || (a.o - b.o));
    const rows = sorted.map(s => '<div class="row' + (isDone(s) ? ' done' : '') + '"><button class="box" data-done="' + s.id + '" aria-label="Toggle step">\\u2713</button><span class="txt">' + esc(s.x) + '</span></div>').join('');
    let note = ck.mainN ? '<p class="route-note">\\u2026plus ' + ck.mainN + ' main-path steps through the Soul of Cinder \\u2014 tracked on the timeline.</p>' : '';
    if (e.id === 'ending_d' && !anriRoute) note += '<p class="route-note">Route not chosen yet \\u2014 Anri\\u2019s steps appear once you pick her route above.</p>';
    const blockedHtml = blocked ? '<p class="blocked">\\u26a0 Unavailable with your current routes \\u2014 Anri\\u2019s route is set to \\u201cRoute 2: kill Aldrich together\\u201d. Switch to Route 1: marry Anri to reach this ending.</p>' : '';
    const chips = (e.conflicts || []).map(id => {
      const c = D.conflicts.find(x => x.id === id);
      return c ? '<button class="chip chip-' + c.severity + '" data-conf="' + id + '" aria-expanded="' + (openConfId === id) + '">' + c.severity + '</button>' : '';
    }).join('');
    const confPanel = (openConfId && (e.conflicts || []).includes(openConfId)) ? (() => {
      const c = D.conflicts.find(x => x.id === openConfId);
      return '<div class="confpanel"><p class="t"><strong>' + esc(c.title) + '</strong></p><p>' + esc(c.description) + '</p><p><strong>Resolution:</strong> ' + esc(c.resolution) + '</p></div>';
    })() : '';
    const dcount = ck.rest.filter(isDone).length;
    return '<article class="panel ecard"><div class="ehead"><span class="star">\\u2605</span><span class="elabel">' + esc(e.label) + '</span></div>' +
      '<h2>' + esc(e.name) + '</h2><p class="req">' + esc(e.requirements) + '</p>' +
      blockedHtml +
      (chips ? '<div class="chips">' + chips + '</div>' + confPanel : '') +
      '<div class="cprog"><span>' + dcount + ' / ' + ck.rest.length + '</span><span class="cbar"><span class="cfill" style="display:block;width:' + (ck.rest.length ? 100 * dcount / ck.rest.length : 0) + '%"></span></span></div>' +
      '<div class="cklist">' + rows + note + '</div></article>';
  }).join('');
  journey();
}
document.addEventListener('click', (e) => {
  const rb = e.target.closest('.rbtn');
  if (rb) { anriRoute = rb.dataset.r || null; saveRoute(); render(); return; }
  const cf = e.target.closest('[data-conf]');
  if (cf) { openConfId = openConfId === cf.dataset.conf ? null : cf.dataset.conf; render(); return; }
  const dn = e.target.closest('[data-done]');
  if (dn) { if (done.has(dn.dataset.done)) done.delete(dn.dataset.done); else done.add(dn.dataset.done); save(); render(); return; }
});
try { render(); } catch (e) { /* static content stands */ }
"""

ENDINGS_BODY = """
    <div class="ewrap">
      <div class="routepick">
        <span class="rh">Anri\u2019s route</span>
        <div class="opts" id="anriPick">""" + route_pick_html() + """</div>
      </div>
      <div class="cards" id="ecards">""" + endings_cards_html() + """</div>
    </div>"""


# ============================================================= CONFLICTS PAGE
CONFLICTS_CSS = """
.cwrap{display:grid;gap:26px;width:100%;max-width:860px}
.search{width:100%;max-width:560px;margin:0 auto}
.search input{width:100%;background:rgba(10,20,34,.55);border:1px solid var(--hairline);color:var(--pg-ink);font:500 1.05rem/1.4 'Cormorant Garamond',Georgia,serif;padding:12px 18px;letter-spacing:.03em;outline:none}
.search input:focus{border-color:var(--pg-ember)}
.sevgroup .sh{display:flex;align-items:baseline;gap:14px;margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid var(--hairline);flex-wrap:wrap}
.sevgroup .sh h2{font-family:'Cinzel',Georgia,serif;font-size:1.05rem;letter-spacing:.3em;text-transform:uppercase;color:var(--pg-ink);margin:0}
.sevgroup .sh .cnt{color:var(--pg-faint);font-style:italic;font-size:1rem}
.sevgroup .sh .lgd{color:var(--pg-faint);font-size:.95rem;margin-left:auto;letter-spacing:.03em}
.citem{margin-bottom:14px}
.citem summary{list-style:none;cursor:pointer}
.citem summary::-webkit-details-marker{display:none}
.citem .chead{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:transparent;border:none;padding:14px 18px;position:relative;z-index:1}
.citem .chead .ct{color:var(--ink);font-size:1.15rem;font-weight:600;flex:1}
.citem .chead .car{color:var(--faint);transition:transform .25s}
.citem[open] .chead .car{transform:rotate(90deg)}
.cbody{padding:0 18px 16px;border-top:1px solid var(--edge);display:grid;gap:9px;animation:fadein .3s ease;position:relative;z-index:1}
.cbody p{margin:0;color:var(--muted);font-size:1.05rem}
.cbody .t{color:var(--ink);font-size:1.12rem}
.cbody .res strong, .cbody .desc strong{color:var(--ink)}
.cbody .aff a{color:var(--gold);text-decoration:none;border-bottom:1px dotted var(--gold)}
.cbody .unv{font-style:italic;color:var(--faint)}
"""

def conflicts_groups_html():
    out = []
    for sev in ['fatal', 'missable', 'exclusive', 'warning']:
        items = [c for c in DATA['conflicts'] if c['severity'] == sev]
        if not items:
            continue
        head = ('<div class="sh"><span class="chip chip-' + sev + '">' + sev + '</span>'
                '<h2>' + sev + '</h2><span class="cnt" data-total="' + str(len(items)) + '">'
                + str(len(items)) + '</span><span class="lgd">' + esc(DATA['severities'][sev])
                + '</span></div>')
        bodies = []
        for c in items:
            affects = ' \u00b7 '.join(
                '<a href="mockup-d-quests.html#' + a + '">' + esc(quest_by_id[a]['title']) + '</a>'
                for a in c['affects'])
            unv = ('<p class="unv">Unverified detail (' + esc(c['confidence'])
                   + ' confidence) \u2014 sources disagree.</p>') if c.get('confidence') else ''
            search = esc((c['title'] + ' ' + c['description'] + ' ' + c['resolution'])
                         .lower()).replace('"', '&quot;')
            bodies.append(
                '<details class="panel citem" data-search="' + search + '">'
                '<summary class="chead"><span class="ct">' + esc(c['title']) + '</span>'
                '<span class="chip chip-' + c['severity'] + '">' + c['severity'] + '</span>'
                '<span class="car">\u203a</span></summary>'
                '<div class="cbody"><p class="t">' + esc(c['title']) + '</p>'
                '<p class="desc">' + esc(c['description']) + '</p>'
                '<p class="res"><strong>Resolution:</strong> ' + esc(c['resolution']) + '</p>'
                '<p class="aff"><strong>Affects:</strong> ' + affects + '</p>' + unv + '</div></details>')
        out.append('<section class="sevgroup">' + head + ''.join(bodies) + '</section>')
    return ''.join(out)


CONFLICTS_JS = """
document.getElementById('csearch').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.sevgroup').forEach(g => {
    let n = 0;
    g.querySelectorAll('.citem').forEach(it => {
      const hit = !q || (it.dataset.search || '').toLowerCase().includes(q);
      it.hidden = !hit;
      if (hit) n++;
    });
    g.hidden = n === 0;
    const cnt = g.querySelector('.cnt');
    if (cnt) cnt.textContent = q ? n + ' shown' : cnt.dataset.total;
  });
});
try { journey(); } catch (e) {}
"""

CONFLICTS_BODY = """
    <div class="cwrap">
      <div class="search"><input id="csearch" type="search" placeholder="Search conflicts\u2026" aria-label="Search conflicts"></div>
      <div id="cgroups">""" + conflicts_groups_html() + """</div>
    </div>"""


# ============================================================== SETTINGS PAGE
SETTINGS_CSS = """
.swrap{display:grid;gap:26px;width:100%;max-width:680px}
.sh2{font-family:'Cinzel',Georgia,serif;font-size:.9rem;letter-spacing:.3em;text-transform:uppercase;color:var(--gold);margin:0 0 14px;padding-bottom:8px;border-bottom:1px solid var(--edge);position:relative;z-index:1}
.setrow{display:flex;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid color-mix(in srgb,var(--edge) 45%,transparent);position:relative;z-index:1}
.setrow:last-of-type{border-bottom:none}
.setrow .lab{flex:1}
.setrow .lab .n{color:var(--ink);font-size:1.1rem;font-weight:600}
.setrow .lab .d{color:var(--muted);font-size:.98rem;font-style:italic}
.switch{width:64px;height:36px;border-radius:99px;border:1px solid var(--edge2);background:rgba(74,100,120,.25);position:relative;cursor:pointer;flex:none;padding:0;transition:background .2s}
.switch::after{content:"";position:absolute;top:3px;left:3px;width:28px;height:28px;border-radius:50%;background:var(--paper2);border:1px solid var(--edge2);transition:transform .2s}
.switch[aria-checked="true"]{background:var(--ok)}
.switch[aria-checked="true"]::after{transform:translateX(27px);border-color:var(--ok)}
.rgroup{display:grid;gap:8px;padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--edge) 45%,transparent);position:relative;z-index:1}
.rgroup:last-of-type{border-bottom:none}
.rgroup .gl{color:var(--ink);font-size:1.1rem;font-weight:600}
.rgroup .opts{display:flex;gap:8px;flex-wrap:wrap}
.orbtn{background:transparent;border:1px solid var(--edge2);color:var(--muted);padding:8px 16px;cursor:pointer;font-size:.95rem;transition:all .2s}
.orbtn:hover{border-color:var(--ink);color:var(--ink)}
.orbtn.on{background:var(--gold);border-color:var(--gold);color:#f4ecd8}
.datarow{display:flex;gap:12px;flex-wrap:wrap;position:relative;z-index:1;padding-top:4px}
.btn{background:transparent;border:1px solid var(--edge2);color:var(--ink);padding:12px 22px;cursor:pointer;font-family:'Cinzel',Georgia,serif;letter-spacing:.18em;text-transform:uppercase;font-size:.82rem;transition:all .2s}
.btn:hover{border-color:var(--ink);background:rgba(46,90,122,.08)}
.btn.danger{border-color:var(--red);color:var(--red)}
.btn.danger:hover{background:rgba(138,58,58,.1)}
.pcount{color:var(--muted);font-style:italic;margin:0 0 14px;position:relative;z-index:1}
.srclist{margin:0;padding-left:1.2em;color:var(--muted);font-size:1.02rem;position:relative;z-index:1}
.srclist li{margin-bottom:6px}
.notelist{margin:0;padding-left:1.2em;color:var(--muted);font-size:1.02rem;font-style:italic;position:relative;z-index:1}
"""

SETTING_DEFS = [
    ('includeDlc', 'Include DLC', 'Show the Ashes of Ariandel and Ringed City chapters and quests.', False),
    ('includeOptional', 'Include optional content', 'Show steps and quests marked optional.', True),
    ('hideCompleted', 'Hide completed steps', 'Completed steps disappear from the timeline.', False),
    ('showUnverified', 'Show unverified details', 'Show the \u201cunverified detail\u201d badge on steps the sources disagree on.', True),
    ('autoScroll', 'Auto-scroll to current', 'On load, jump to the first incomplete chapter.', True),
]
ROUTE_DEFAULTS = {'anri_routes': None, 'irina_routes': 'irina_holy',
                 'heysel_vs_sirris': 'sirris', 'ending_choice': None}


def settings_body_html():
    toggles = ''.join(
        '<div class="setrow"><div class="lab"><div class="n">' + n + '</div><div class="d">' + d
        + '</div></div><button class="switch" role="switch" aria-checked="' + str(on).lower()
        + '" data-t="' + k + '" aria-label="' + n + '"></button></div>'
        for k, n, d, on in SETTING_DEFS)
    groups = []
    for g in DATA['routes']:
        default = ROUTE_DEFAULTS.get(g['id'])
        opts = ['<button class="orbtn' + (' on' if default is None else '')
                + '" data-rg="' + g['id'] + '" data-ro="">Not chosen</button>']
        for o in g['options']:
            opts.append('<button class="orbtn' + (' on' if default == o['id'] else '')
                        + '" data-rg="' + g['id'] + '" data-ro="' + o['id'] + '">'
                        + esc(o['label']) + '</button>')
        groups.append('<div class="rgroup"><div class="gl">' + esc(g['label']) + '</div><div class="opts">'
                      + ''.join(opts) + '</div></div>')
    src = ''.join('<li>' + esc(s) + '</li>' for s in DATA['sources'])
    notes = ''.join('<li>' + esc(s) + '</li>' for s in DATA['notes'])
    return """
    <div class="swrap">
      <section class="panel"><h2 class="sh2">Content filters</h2><div id="toggles">""" + toggles + """</div></section>
      <section class="panel"><h2 class="sh2">Route defaults</h2><div id="routes">""" + ''.join(groups) + """</div></section>
      <section class="panel"><h2 class="sh2">Your progress</h2>
        <p class="pcount" id="pcount">0 of """ + str(N_STEPS) + """ steps completed, saved on this device.</p>
        <div class="datarow">
          <button class="btn" onclick="exportProgress()">Export progress</button>
          <label class="btn" style="display:inline-flex;align-items:center">Import progress<input type="file" accept="application/json" hidden onchange="importProgress(this)"></label>
          <button class="btn danger" onclick="resetAll()">Reset progress</button>
        </div>
      </section>
      <section class="panel"><h2 class="sh2">Sources and unverified details</h2>
        <ul class="srclist" id="srclist">""" + src + """</ul>
        <ul class="notelist" id="notelist">""" + notes + """</ul>
      </section>
    </div>"""


SETTINGS_JS = """
const SKEY = 'ds3-mockup-d-settings';
const DEFAULTS = { settings: { includeDlc: false, includeOptional: true, hideCompleted: false, showUnverified: true, autoScroll: true }, routes: { irina_routes: 'irina_holy', heysel_vs_sirris: 'sirris' } };
let S;
try { S = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(SKEY) || '{}')); S.settings = Object.assign({}, DEFAULTS.settings, S.settings || {}); S.routes = Object.assign({}, DEFAULTS.routes, S.routes || {}); } catch (e) { S = JSON.parse(JSON.stringify(DEFAULTS)); }
function saveS() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {} }
const SETTING_DEFS = [
  ['includeDlc', 'Include DLC', 'Show the Ashes of Ariandel and Ringed City chapters and quests.'],
  ['includeOptional', 'Include optional content', 'Show steps and quests marked optional.'],
  ['hideCompleted', 'Hide completed steps', 'Completed steps disappear from the timeline.'],
  ['showUnverified', 'Show unverified details', 'Show the \\u201cunverified detail\\u201d badge on steps the sources disagree on.'],
  ['autoScroll', 'Auto-scroll to current', 'On load, jump to the first incomplete chapter.']
];
function render() {
  document.getElementById('toggles').innerHTML = SETTING_DEFS.map(([k, n, d]) =>
    '<div class="setrow"><div class="lab"><div class="n">' + n + '</div><div class="d">' + d + '</div></div>' +
    '<button class="switch" role="switch" aria-checked="' + S.settings[k] + '" data-t="' + k + '" aria-label="' + n + '"></button></div>').join('');
  document.getElementById('routes').innerHTML = D.routes.map(g =>
    '<div class="rgroup"><div class="gl">' + esc(g.label) + '</div><div class="opts">' +
    '<button class="orbtn' + (S.routes[g.id] ? '' : ' on') + '" data-rg="' + g.id + '" data-ro="">Not chosen</button>' +
    g.options.map(o => '<button class="orbtn' + (S.routes[g.id] === o.id ? ' on' : '') + '" data-rg="' + g.id + '" data-ro="' + o.id + '">' + esc(o.label) + '</button>').join('') +
    '</div></div>').join('');
  const n = D.steps.filter(isDone).length;
  document.getElementById('pcount').textContent = n + ' of ' + D.steps.length + ' steps completed, saved on this device.';
  journey();
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-t]');
  if (t) { S.settings[t.dataset.t] = !S.settings[t.dataset.t]; saveS(); render(); return; }
  const r = e.target.closest('[data-rg]');
  if (r) {
    const gid = r.dataset.rg, oid = r.dataset.ro || null;
    if (oid && S.routes[gid] && S.routes[gid] !== oid) {
      if (!confirm('You already chose a different option for this route.\\nSwitch anyway?')) return;
    }
    if (oid) S.routes[gid] = oid; else delete S.routes[gid];
    saveS(); render(); return;
  }
});
function exportProgress() {
  const blob = new Blob([JSON.stringify({ v: 1, done: Object.fromEntries([...done].map(x => [x, true])), counters, routes: S.routes, settings: S.settings }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'ds3-progress.json'; a.click();
  URL.revokeObjectURL(a.href);
}
function importProgress(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const o = JSON.parse(rd.result);
      done = new Set(Object.keys(o.done || {}));
      counters = o.counters || {};
      if (o.settings) S.settings = Object.assign({}, DEFAULTS.settings, o.settings);
      if (o.routes) S.routes = o.routes;
      save(); saveS(); render();
    } catch (err) { alert('That file is not valid progress JSON.'); }
  };
  rd.readAsText(f);
  input.value = '';
}
function resetAll() {
  if (!confirm('Reset ALL progress? This cannot be undone.')) return;
  done = new Set(); counters = {}; save(); render();
}
try { render(); } catch (e) { /* static content stands */ }
"""


# ==================================================================== output
write('mockup-d-quests.html', shell(
    'Mockup D \u2014 Quest Log \u00b7 Focus', 'Quests',
    'Reference \u00b7 the ledger', 'Quest Log',
    'Every quest with its progress and steps, rendered from the data.',
    QUESTS_CSS, QUESTS_BODY, QUESTS_JS))

write('mockup-d-endings.html', shell(
    'Mockup D \u2014 Endings \u00b7 Focus', 'Endings',
    'The four ends', 'Endings',
    'Requirements and a live checklist for every ending. Ending D depends on Anri\u2019s route.',
    ENDINGS_CSS, ENDINGS_BODY, ENDINGS_JS))

write('mockup-d-conflicts.html', shell(
    'Mockup D \u2014 Conflicts \u00b7 Focus', 'Conflicts',
    'Reference \u00b7 know the rules', 'Conflicts',
    'Every conflict, grouped by severity. The primary display stays inline in the timeline \u2014 this is the index.',
    CONFLICTS_CSS, CONFLICTS_BODY, CONFLICTS_JS))

write('mockup-d-settings.html', shell(
    'Mockup D \u2014 Settings \u00b7 Focus', 'Settings',
    'Preferences \u00b7 your journey, your rules', 'Settings',
    'Filters, route defaults, and your progress \u2014 kept on this device.',
    SETTINGS_CSS, settings_body_html(), SETTINGS_JS))

print('done')
