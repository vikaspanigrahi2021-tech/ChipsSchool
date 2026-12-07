#!/usr/bin/env python3
"""Builds every ChipSchool page from shared parts, so the head, rail, menu and footer stay identical."""
import re, html, json, pathlib
ROOT = pathlib.Path(__file__).parent

# The ChipSchool processor on X Layer. Empty until it is created through the factory (see processor.html);
# then paste its address here and rebuild. It feeds the lab tape-out, how-it-works and verify.
CPU_ADDR = "0x97b60bb5dd99ef0463293404d495bc00ffa5ac82"

PAGES = [("index.html", "Home"), ("levels.html", "Levels"), ("progress.html", "Progress"), ("gates.html", "Gates"), ("sandbox.html", "Sandbox"), ("chips.html", "Chips"), ("stack.html", "Stack"), ("how-it-works.html", "How it works"), ("decode.html", "Decoder"), ("verify.html", "Verify"), ("teach.html", "Teach"), ("about.html", "About")]

SITE = "https://chipschool-tawny.vercel.app"   # the live address, for share previews (crawlers need a full URL)

def head(title, desc, extra=""):
    return f'''<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE}/share.jpg">
<meta property="og:site_name" content="ChipSchool">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#cfcecb">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="img/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preload" href="fonts/BodoniModa.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/Montserrat.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.replace('no-js','js')</script>
<link rel="stylesheet" href="css/site.css">
{extra}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
'''

def rail(first):
    return f'''<header class="rail" id="rail">
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Open the menu"><i></i></button>
  <a class="rail__v rail__top rail__name" href="index.html" style="text-decoration:none">ChipSchool · Chip design on X Layer</a>
  <div class="rail__now" aria-live="polite"><span id="now">{first}</span></div>
  <span class="rail__v rail__bot">X Layer · TapeOut</span>
  <svg class="rail__mark" viewBox="0 0 28 28" aria-hidden="true"><rect x="7" y="7" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 3v4M14 3v4M18 3v4M10 21v4M14 21v4M18 21v4M3 10h4M3 14h4M3 18h4M21 10h4M21 14h4M21 18h4" stroke="currentColor" stroke-width="1.4"/></svg>
</header>
'''

SHEET_NOTE = {"index.html": "Start here", "levels.html": "8 lessons", "progress.html": "XP, certificate", "gates.html": "NAND, LATCH 3D",
              "sandbox.html": "Draw any circuit", "chips.html": "Packages in 3D", "stack.html": "Lab to X Layer", "how-it-works.html": "Tape-out steps",
              "decode.html": "Read a netlist", "verify.html": "Check on chain", "teach.html": "For classrooms", "about.html": "Why and roadmap"}

def sheet(cur):
    items = "".join(f'<li><a href="{f}"{" aria-current=\"page\"" if f == cur else ""}><span class="sheet__t">{n}</span><small class="sheet__n">{SHEET_NOTE.get(f, "")}</small></a></li>' for f, n in PAGES)
    return (f'<nav class="sheet" id="sheet" aria-label="Pages"><p class="sheet__k">Menu · {len(PAGES)} pages</p><ol>{items}</ol>'
            f'<div class="sheet__foot"><span>X Layer · TapeOut</span><a class="btn btn--fill sheet__cta" href="index.html#lab">Open the lab <i class="arr" aria-hidden="true"></i></a></div></nav>\n')

def foot():
    links = "".join(f'<a class="link" href="{f}">{n}</a>' for f, n in PAGES[1:])
    return f'''<footer class="foot">
  <span>© 2026 ChipSchool · Chip design lessons on X Layer</span>
  <nav aria-label="Footer">{links}<a class="link" href="privacy.html">Privacy</a></nav>
</footer>
'''

SCRIPTS = '<script src="vendor/anime.min.js"></script>\n<script src="js/fx.js"></script>\n<script src="js/site.js"></script>\n<script src="js/scenes.js"></script>\n'
def end(extra=""):
    return SCRIPTS + extra + "</body>\n</html>\n"

def disp(*lines, cls="display reveal", id_=None, tag="h1", italic_last=False):
    out = []
    for i, l in enumerate(lines):
        t = f"<i>{l}</i>" if italic_last and i == len(lines) - 1 else l
        out.append(f'<span class="ln l{i+1}"><span>{t}</span></span>')
    idat = f' id="{id_}"' if id_ else ""
    return f'<{tag} class="{cls}"{idat}>{"".join(out)}</{tag}>'


import random

def chapter_card(num, lines, text, id_, chapter):
    """A full-screen black card in the manner of a book's chapter opener: the word is set in scattered
    letters that assemble as you scroll, then a hairline slash is drawn through it."""
    rnd = random.Random(sum(map(ord, id_)))
    word = " ".join(w for w, _ in lines)
    out = []; n = 0
    for li, (w, indent) in enumerate(lines):
        ls = []
        for ch in w:
            x = rnd.uniform(-34, 34); y = rnd.uniform(-30, 30); r = rnd.uniform(-50, 50); z = rnd.uniform(-.5, 1.1); d = rnd.uniform(0, .26)
            ls.append(f'<span class="cl" data-x="{x:.1f}" data-y="{y:.1f}" data-r="{r:.0f}" data-z="{z:.2f}" data-d="{d:.2f}">{ch}</span>')
            n += 1
        out.append(f'<span class="card__ln" style="--in:{indent}em">{"".join(ls)}</span>')
    return f'''
  <section class="card" data-card data-dark data-chapter="{chapter}" aria-labelledby="{id_}">
    <div class="card__pin">
      <p class="card__num"><span>Chapter</span> {num}</p>
      <h2 class="card__word" id="{id_}" aria-label="{word}"><span aria-hidden="true">{"".join(out)}</span></h2>
      <svg class="card__slash" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="34" y1="86" x2="70" y2="12" pathLength="100"/></svg>
      <p class="card__text drop">{text}</p>
    </div>
  </section>
'''


BLUEPRINT = '''
  <section class="bp" id="blueprint" data-chapter="Blueprint" aria-labelledby="bp-h" data-blueprint>
    <div class="bp__pin">
      <figure class="bp__frame">
        <img class="bp__draw" src="img/bp-draw-1000.jpg" srcset="img/bp-draw-1000.jpg 1000w, img/bp-draw.jpg 2000w" sizes="100vw" alt="A technical drawing of the ChipSchool board: the CS7400N chip with its 40 leads, the traces, a clock crystal, capacitors and two output LEDs, with callouts, a dimension and a title block." width="2000" height="1125" loading="lazy">
        <img class="bp__real" src="img/bp-real-1000.jpg" srcset="img/bp-real-1000.jpg 1000w, img/bp-real.jpg 2000w" sizes="100vw" alt="The same board built: a black circuit board with copper traces, the chip and two lit red LEDs." width="2000" height="1125" loading="lazy">
        <div class="bp__scan" aria-hidden="true"><span class="bp__read">X 000.0 mm</span></div>
      </figure>
      <h2 class="bp__h" id="bp-h"><span>You draw it.</span><span>X Layer <i>runs it.</i></span></h2>
      <p class="bp__note">Every circuit starts as a drawing in the lab. Tape it out and it becomes a part on X Layer that anyone can run.</p>
      <p class="bp__hint" aria-hidden="true">Scroll to build it</p>
    </div>
  </section>
'''

INSIDE = '''
  <section class="inside" id="inside" data-inside data-dark data-chapter="Inside" aria-labelledby="inside-h">
    <div class="inside__pin">
      <div class="inside__stage" data-die3d data-cursor="Scroll"><img src="img/chip-poster.jpg" alt="" width="981" height="468"></div>
      <h2 class="inside__h" id="inside-h">Inside a chip, <i>layer by layer</i></h2>
      <ol class="inside__steps">
        <li><span class="n">01</span><h3>The package</h3><p>The black case and its forty pins are all most people see of a chip.</p></li>
        <li><span class="n">02</span><h3>The die</h3><p>Lift the lid and a square of silicon sits inside, tied to every pin by a bond wire.</p></li>
        <li><span class="n">03</span><h3>The gates</h3><p>The die is a grid of gates. A signal crosses it one gate at a time, the way your circuits run in the lab.</p></li>
        <li><span class="n">04</span><h3>Your circuit</h3><p>Four of those gates make XOR: A and B in, Y out. Level four teaches you to wire it, in 28 bytes of TAP-02.</p></li>
      </ol>
      <div class="inside__meter" aria-hidden="true"><i></i></div>
    </div>
  </section>
'''
def traces_svg():
    rnd = random.Random(11); paths = []; dots = []
    for i in range(18):
        side = i % 3
        if side == 0:   # from the left edge, run right then bend
            y = rnd.randint(60, 860); x1 = rnd.randint(120, 520); d = rnd.choice([-1, 1]) * rnd.randint(40, 140)
            x2 = x1 + abs(d); x3 = x2 + rnd.randint(120, 420)
            pts = [(0, y), (x1, y), (x2, y + d), (x3, y + d)]
        elif side == 1: # from the bottom edge, run up then bend
            x = rnd.randint(80, 1360); y1 = rnd.randint(560, 820); d = rnd.choice([-1, 1]) * rnd.randint(40, 120)
            pts = [(x, 900), (x, y1), (x + d, y1 - abs(d)), (x + d, y1 - abs(d) - rnd.randint(80, 260))]
        else:           # from the right edge, run left then bend
            y = rnd.randint(60, 860); x1 = 1440 - rnd.randint(120, 480); d = rnd.choice([-1, 1]) * rnd.randint(40, 140)
            pts = [(1440, y), (x1, y), (x1 - abs(d), y + d), (x1 - abs(d) - rnd.randint(100, 360), y + d)]
        dpath = "M" + " L".join(f"{x} {y}" for x, y in pts)
        hot = ' class="hot"' if i in (2, 7, 13) else ""
        paths.append(f'<path{hot} d="{dpath}"/>'); dots.append(f'<circle cx="{pts[-1][0]}" cy="{pts[-1][1]}" r="3.2"/>')
    return '<svg class="traces" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + "".join(paths) + "".join(dots) + "</svg>"

def marquee(words, dark=False, direction="left", label=""):
    items = "".join(f"<span>{w}</span>" for w in words)
    return f'<div class="marquee{" marquee--dark" if dark else ""}" aria-hidden="true"><div class="marquee__track" data-dir="{direction}">{items}{items}{items}{items}</div></div>\n'

# ---------------- the levels (one source for the home index, the levels page and the lab) ----------------
LEVELS = [
    dict(id="not", name="NOT", ins=["A"], outs=["Y"], f=lambda v: [1 - v[0]], best=1, learn="A NAND gate with both inputs tied together turns a 1 into a 0. Every other circuit starts here.", idea="Inversion"),
    dict(id="and", name="AND", ins=["A", "B"], outs=["Y"], f=lambda v: [v[0] & v[1]], best=2, learn="NAND is “not AND”, so a second gate undoes the “not”. You chain gates for the first time.", idea="Chaining"),
    dict(id="or", name="OR", ins=["A", "B"], outs=["Y"], f=lambda v: [v[0] | v[1]], best=3, learn="Invert both inputs, then NAND them. De Morgan's law, built by hand.", idea="De Morgan"),
    dict(id="xor", name="XOR", ins=["A", "B"], outs=["Y"], f=lambda v: [v[0] ^ v[1]], best=4, learn="The classic four-gate puzzle: one gate's output feeds two others. Reuse is how real chips save area.", idea="Reuse"),
    dict(id="half", name="Half adder", ins=["A", "B"], outs=["Sum", "Carry"], f=lambda v: [v[0] ^ v[1], v[0] & v[1]], best=5, learn="Two outputs at once: the sum bit and the carry. The last two gates are the pins, in order.", idea="Two outputs"),
    dict(id="mux", name="Multiplexer", ins=["S", "A", "B"], outs=["Y"], f=lambda v: [v[2] if v[0] else v[1]], best=4, learn="A select line chooses which input reaches the output. This is how a processor picks between signals.", idea="Selection"),
    dict(id="full", name="Full adder", ins=["A", "B", "Cin"], outs=["Sum", "Cout"], f=lambda v: [(v[0] + v[1] + v[2]) & 1, (v[0] + v[1] + v[2]) >> 1], best=9, learn="Three bits in, a sum and a carry out. Chain eight of these and you have the adder in a CPU.", idea="Arithmetic"),
    dict(id="mem", name="1-bit memory", ins=["D"], outs=["Q"], f=None, best=1, learn="A LATCH remembers: each beat, Q shows what D was on the beat before. The chain checks it with step().", idea="State"),
]

def truth(lv):
    if lv["f"] is None:
        seq = [1, 0, 1, 1, 0]; rows = []; prev = 0
        for t, d in enumerate(seq):
            rows.append([t + 1, d, prev if t else 0]); prev = d
        head_ = ["Beat", "D", "Q"]
        body = "".join("<tr>" + "".join(f'<td class="{"one" if (j > 0 and c) else ""}">{c}</td>' for j, c in enumerate(r)) + "</tr>" for r in rows)
        cap = "Q follows D one beat later."
    else:
        n = len(lv["ins"]); head_ = lv["ins"] + lv["outs"]; body = ""
        for x in range(1 << n):
            v = [(x >> (n - 1 - i)) & 1 for i in range(n)]; o = lv["f"](v)
            body += "<tr>" + "".join(f'<td class="{"one" if c else ""}">{c}</td>' for c in v + o) + "</tr>"
        cap = f"All {1 << n} rows must match."
    th = "".join(f"<th>{h}</th>" for h in head_)
    return f'<table class="tt"><thead><tr>{th}</tr></thead><tbody>{body}</tbody><caption>{cap}</caption></table>'

def level_card(l, i):
    """The hover card for a level: the question, never the answer. Its truth table (or memory beats) and the target."""
    if l["f"] is None:
        seq = MEM_SEQ
        head = "<tr><th>Beat</th>" + "".join(f"<td>{k+1}</td>" for k in range(len(seq))) + "</tr>"
        body = "<tr><th>D</th>" + "".join(f'<td class="{"one" if d else ""}">{d}</td>' for d in seq) + "</tr>"
        body += "<tr><th>Q</th>" + "".join(f'<td class="{"one" if q else ""}">{q}</td>' for q in [0] + seq[:-1]) + "</tr>"
        table = f'<table class="lc__t lc__t--seq">{head}{body}</table>'
    else:
        n = len(l["ins"])
        rows = ""
        for x in range(1 << n):
            v = [(x >> (n - 1 - k)) & 1 for k in range(n)]; o = l["f"](v)
            rows += "<tr>" + "".join(f'<td class="{"one" if b else ""}">{b}</td>' for b in v) + '<td class="sep"></td>' + "".join(f'<td class="o {"one" if b else ""}">{b}</td>' for b in o) + "</tr>"
        table = f'<table class="lc__t"><tr>{"".join(f"<th>{h}</th>" for h in l["ins"])}<th class="sep"></th>{"".join(f"<th>{h}</th>" for h in l["outs"])}</tr>{rows}</table>'
    part = "LATCH" if l["f"] is None else "NAND"
    return (f'<span class="lc" aria-hidden="true"><span class="lc__k">Level {i+1:02d} · {l["idea"]}</span>{table}'
            f'<span class="lc__f">Best: {l["best"]} {part}{"s" if l["best"] > 1 else ""}</span></span>')

def toc(link_prefix="levels.html#"):
    rows = "".join(f'''<li><a href="{link_prefix}level-{l["id"]}" data-cursor="Open"><span class="n">{i+1:02d}</span><span class="t">{l["name"]}</span><span class="d">{l["learn"].split(". ")[0].rstrip(".")}.</span><span class="g">{l["best"]} gate{"s" if l["best"] > 1 else ""}</span><i class="a" aria-hidden="true"></i>{level_card(l, i)}</a></li>''' for i, l in enumerate(LEVELS))
    return f'<ol class="toc">{rows}</ol>'

# ---------------- pages ----------------
def page_home():
    main = (ROOT / "parts" / "home_main.html").read_text(encoding="utf-8").replace("{{CPU}}", CPU_ADDR).replace("{{PASSING}}", str(SCAN["passing"]))
    ex = json.dumps({lv: dict(cpu=c, id=cid, gates=g, name=nm) for lv, c, cid, g, nm in EXAMPLES}, separators=(",", ":"))
    main = main.replace('id="labChain"', f'id="labChain" data-ex="{html.escape(ex)}"', 1)
    levels_sec = f'''
  <section class="sec" id="curriculum" data-chapter="Levels" aria-labelledby="levels-h">
    <div class="sec-head">
      {disp("Eight", "levels", tag="h2", id_="levels-h", italic_last=True)}
      <div class="fade"><h3 class="caps">From one gate to an adder.</h3><p class="small">Each level adds one idea, with hints in three steps: an idea, a start, then the answer. The number on the right is the fewest gates that pass it.</p></div>
    </div>
    {toc()}
  </section>
'''
    built_sec = f'''
  <section class="sec sec--dark" id="built" data-chapter="TapeOut" data-dark aria-labelledby="built-h">
    <div class="sec-head">
      {disp("Built", "on Tape", "Out", tag="h2", id_="built-h")}
      <div class="fade"><h3 class="caps">The same parts as every TapeOut chip.</h3><p class="small">Your circuit is not a picture of a chip. It is the netlist format, processor and calls that TapeOut uses on X Layer. <a class="link" href="how-it-works.html" style="color:var(--bone)">See how it works</a> · <a class="link" href="chips.html" style="color:var(--bone)">Six real chips in 3D</a></p></div>
    </div>
    <div class="facts fade">
      <div><b><span data-count="2">2</span></b><p>Transistor types build every circuit: NAND computes, LATCH remembers.</p></div>
      <div><b><span data-count="7">7</span> bytes</b><p>One NAND gate in TAP-02: an opcode and the two signals it reads.</p></div>
      <div><b><span data-count="1">1</span> tx</b><p>Tapes out a whole circuit and gives it an ID on X Layer.</p></div>
      <div><b>eval()</b><p>The free read call that grades a circuit on every input.</p></div>
      <div><b><span data-count="{SCAN["passing"]}">{SCAN["passing"]}</span></b><p>Circuits already on X Layer that pass a ChipSchool logic level. <a class="link" href="verify.html#live" style="color:var(--bone)">Check one now</a></p></div>
    </div>
  </section>
'''
    c_lab = chapter_card("III", [("The", 0), ("La", 2.2), ("b", 4.6)], "Eight levels, each graded on every input in your browser before X Layer ever sees them.", "card-lab", "The lab")
    c_in = chapter_card("II", [("In", 0), ("si", 1.6), ("de", 3.4)], "Lift the lid of a chip and keep going down: the die, the gates, and four of them that make the XOR you will build.", "card-in", "Inside")
    main = main.replace('  <section class="lab-sec"', c_in + INSIDE + levels_sec + built_sec + BLUEPRINT + c_lab + '  <section class="lab-sec"', 1)
    main = main.replace('<section class="hero" id="top"', '<section class="hero" id="top" data-first', 1)
    main = main.replace('    </h1>\n    <div class="hero__foot', '    </h1>\n    <svg class="hero__slash" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="34" y1="96" x2="66" y2="4" pathLength="100"/></svg>\n    <div class="hero__foot', 1)
    main = main.replace('aria-labelledby="hero-h">', 'aria-labelledby="hero-h">\n    ' + traces_svg() + '\n    <p class="chain"><i aria-hidden="true"></i>X Layer · chain 196</p>', 1)
    main = main.replace('  <section class="story"', marquee(["NAND", "LATCH", "TAP-02", "<em>eval()</em>", "<em>step()</em>", "X Layer", "TapeOut"]) + '  <section class="story"', 1)
    main = main.replace('<section class="story" id="story"', '<section class="story" id="story" data-cursor="Scroll"', 1)
    main = main.replace('class="frame frame--chip clip" data-chip3d', 'class="frame frame--chip clip" data-chip3d data-cursor="Move"', 1)
    main = main.replace('  <section class="close"', marquee(["Wire", "Pass", "Tape out", "Prove"], dark=True, direction="right") + chapter_card("IV", [("Tape", 0), ("O", 3.2), ("ut", 4.4)], "One transaction puts your circuit on X Layer, where it gets an ID and anyone can run it.", "card-tape", "Tape out") + '  <section class="close"', 1)
    main = main.replace('  <section class="story"', chapter_card("I", [("The", 0), ("Ch", 1.8), ("ip", 3.9)], "Every chip on TapeOut is built from two parts: NAND to compute, LATCH to remember.", "card-chip", "The chip") + '  <section class="story"', 1)
    main = main.replace('<a class="link" href="mailto:hello@chipschool.example">Email us</a>', ''.join(f'<a class="link" href="{f}">{n}</a>' for f, n in PAGES[1:]) + '<a class="link" href="privacy.html">Privacy</a>')
    loader = (ROOT / "parts" / "loader.html").read_text(encoding="utf-8")
    chip = '''<script type="module">
/* the live chip loads once its frame is near, and not on a data-saving connection */
const st=document.querySelector('[data-chip3d]');
if(st&&!(navigator.connection&&navigator.connection.saveData)){const go=()=>import('./js/chip3d.js');
  const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){io.disconnect();('requestIdleCallback' in window)?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}},{rootMargin:'0px 100% 0px 0px'});io.observe(st)}
const dt=document.querySelector('[data-die3d]');
if(dt&&!(navigator.connection&&navigator.connection.saveData)){const io2=new IntersectionObserver(([e])=>{if(e.isIntersecting){io2.disconnect();import('./js/die3d.js')}},{rootMargin:'120% 0px'});io2.observe(dt)}
const idle=f=>('requestIdleCallback' in window)?requestIdleCallback(f,{timeout:1500}):setTimeout(f,300);
/* heavy 3D waits for the page to finish loading and the main thread to be idle, so text and taps come first on phones */
const lazy=(sel,src)=>{const el=document.querySelector(sel);if(!el||(navigator.connection&&navigator.connection.saveData))return;const go=()=>{const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){o.disconnect();idle(()=>import(src))}},{rootMargin:'100% 0px'});o.observe(el)};document.readyState==='complete'?go():addEventListener('load',go,{once:true})};
lazy('[data-sand]','./js/sand3d.js');lazy('[data-blueprint]','./js/blueprint.js');
</script>
'''
    return (head("ChipSchool: chip design lessons on X Layer", "Eight browser levels from NOT to a full adder, wired from NAND gates. Tape each circuit out on X Layer, where eval() grades it.")
            + loader + rail("ChipSchool") + sheet("index.html") + main + "\n" + end('<script src="js/lab.js"></script>\n<script src="js/tapeout.js"></script>\n<script src="js/labextra.js"></script>\n<script src="js/wins.js"></script>\n<script src="js/tour.js"></script>\n<script src="js/primer.js"></script>\n' + chip))

def page_levels():
    chapters = ""
    for i, l in enumerate(LEVELS):
        name = l["name"]
        chapters += f'''
  <section class="level" id="level-{l["id"]}" data-n="{i+1:02d}" data-chapter="{name}"{' data-dark' if i % 2 else ''} aria-labelledby="lv-{l["id"]}">
    <div>
      <p class="num">Level {i+1:02d} · {l["idea"]}</p>
      <h2 id="lv-{l["id"]}">{name}</h2>
    </div>
    <div class="fade">
      <p class="small" style="max-width:44ch;font-size:15px">{l["learn"]}</p>
      <dl>
        <dt>Inputs</dt><dd>{", ".join(l["ins"])}</dd>
        <dt>Outputs</dt><dd>{", ".join(l["outs"])} (the last {len(l["outs"])} gate{"s" if len(l["outs"]) > 1 else ""})</dd>
        <dt>Fewest gates</dt><dd>{l["best"]} {"LATCH" if l["f"] is None else "NAND"}</dd>
      </dl>
      <a class="btn" href="index.html#lab" data-open-level="{l["id"]}">Open {name} in the lab <i class="arr" aria-hidden="true"></i></a>
    </div>
    <div class="fade">{truth(l)}</div>
  </section>'''
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Levels" aria-labelledby="h">
    {disp("Eight", "levels", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">From a single inverter to the adder inside every processor, one idea at a time. Each level is graded on every input, first in your browser, then on X Layer.</p><a class="btn btn--fill" href="index.html#lab" data-open-level="not">Start level one <i class="arr" aria-hidden="true"></i></a></div>
  </section>
{marquee([l["name"] for l in LEVELS])}  <section class="sec sec--dark" data-chapter="All levels" data-dark aria-label="All eight levels">{toc("#")}</section>
{chapters}
</main>
'''
    return head("Levels: ChipSchool", "All eight ChipSchool levels, from NOT to a full adder and a memory bit, with their inputs, outputs and truth tables.") + rail("Levels") + sheet("levels.html") + body + foot() + end()

def page_how():
    sig = "".join(f'<span{" class=\"out\"" if o else ""}><b>{n}</b>{t}</span>' for n, t, o in [("0", "const 0", 0), ("1", "const 1", 0), ("2", "input A", 0), ("3", "input B", 0), ("4", "g1", 0), ("5", "g2", 0), ("6", "g3", 0), ("7", "g4 → Y", 1)])
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="How it works" aria-labelledby="h">
    {disp("How it", "works", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">A ChipSchool circuit is a real TapeOut circuit: a list of NAND and LATCH gates in the TAP-02 format, stored by a processor contract on X Layer and run by anyone with eval().</p></div>
  </section>

{marquee(["<em>00 000002 000003</em>", "<em>00 000002 000004</em>", "<em>00 000003 000004</em>", "<em>00 000005 000006</em>"])}  <section class="sec sec--dark" id="format" data-chapter="TAP-02" data-dark aria-labelledby="fmt-h">
    <div class="sec-head">{disp("The", "format", tag="h2", id_="fmt-h", italic_last=True)}<div class="fade"><h3 class="caps">Gates as bytes.</h3><p class="small">A netlist is the gates in order. Each gate names the earlier signals it reads, by number.</p></div></div>
    <div class="fade">
      <p class="caps">NAND · 7 bytes</p>
      <div class="bytemap"><span class="op">00</span><span>a</span><span>a</span><span>a</span><span>b</span><span>b</span><span>b</span></div>
      <p class="legend">Opcode 00, then the two input signals as 3-byte numbers.</p>
      <p class="caps">LATCH · 4 bytes</p>
      <div class="bytemap bytemap--4"><span class="op">01</span><span>d</span><span>d</span><span>d</span></div>
      <p class="legend">Opcode 01, then the signal it remembers. Its output is last beat's value.</p>
      <p class="caps">Signal numbers in the XOR level</p>
      <div class="signals">{sig}</div>
      <p class="legend">0 and 1 are constants, then the inputs, then one number per gate in order. The last gates are the output pins.</p>
    </div>
  </section>

  <section class="sec" id="tapeout" data-chapter="Tape-out" aria-labelledby="to-h">
    <div class="sec-head">{disp("Tape", "out", tag="h2", id_="to-h")}<div class="fade"><h3 class="caps">Three calls, one wallet.</h3><p class="small">The lab reads every fee from the chain at the moment you tape out. Transistors are paid in the BEM token, the tape-out fee in OKB.</p></div></div>
    <ol class="steps fade">
      <li><h3 class="caps">Mint the transistors</h3><p class="small">One NAND or LATCH token for each gate you used. The mint takes the protocol fee and mint price in BEM, so the wallet approves BEM first.</p></li>
      <li><h3 class="caps">Call tapeout()</h3><p class="small">Send the netlist bytes with the number of inputs and outputs, plus the processor's tape-out fee.</p></li>
      <li><h3 class="caps">Grade with eval()</h3><p class="small">The circuit gets an ID. eval(id, inputs) returns its outputs to anyone, for free.</p></li>
    </ol>
  </section>

  <section class="sec" id="contracts" data-chapter="Contracts" aria-labelledby="ct-h" style="padding-top:0">
    <div class="twocol">
      <div>{disp("Con", "tracts", tag="h2", id_="ct-h")}<p class="small fade" style="margin-top:28px">TapeOut contracts on X Layer mainnet (chain 196), as read on chain by the open-source TapeSynth and Fusebox projects.</p></div>
      <table class="addr fade">
        <tr><th>Processor factory</th><td>0x1f09DAeFA827f02CBb40967cc91b259763760761<small>Creates processors; each one holds circuits and runs eval() and step().</small></td></tr>
        <tr><th>Container opener</th><td>0x536adD8F30f03b69f6fbF29d425A816A0dC50106<small>Opens a circuit's own account, which can host a site and send messages.</small></td></tr>
        <tr><th>DeWEB site registry</th><td>0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6<small>Stores a website's files on chain, in 24 KB chunks.</small></td></tr>
        <tr><th>DeWEB names</th><td>0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9<small>Binds a .tape name to a container, served through tapekit.org.</small></td></tr>
        <tr><th>TapeSend hub</th><td>0xe61A9C7213a6Aa616C246a2B569e555B417b25ee<small>Messages between circuit containers.</small></td></tr>
        <tr><th>ChipSchool processor</th><td>{CPU_ADDR or "To come"}<small>{"Holds every circuit taped out from the lab." if CPU_ADDR else "Created on X Layer before launch; its address will be listed here."}</small></td></tr>
      </table>
    </div>
  </section>

  <section class="sec sec--dark" id="hosting" data-chapter="Hosting" data-dark aria-labelledby="ho-h">
    <div class="twocol">
      {disp("On", "chain", tag="h2", id_="ho-h", italic_last=True)}
      <div class="prose fade">
        <h3>This site is built for DeWEB</h3>
        <p>Fonts, scripts and pictures all ship with the site, and nothing loads from another server. That lets the whole site live on X Layer through DeWEB and open from a tapekit.org address.</p>
        <h3>Next: a message when you pass</h3>
        <p>When a taped-out circuit passes its level, ChipSchool will send a TapeSend message from its own container to yours, so the pass is recorded on chain as well.</p>
        <p><a class="btn" href="verify.html" style="color:var(--bone)">Check a circuit <i class="arr" aria-hidden="true"></i></a></p>
      </div>
    </div>
  </section>
</main>
'''
    return head("How it works: ChipSchool", "TAP-02 netlists, tape-out on X Layer, eval() grading and the TapeOut contracts ChipSchool uses.") + rail("How it works") + sheet("how-it-works.html") + body + foot() + end()

# Circuits already on X Layer that pass a ChipSchool level, found by a read-only scan of every processor the
# TapeOut factory made (2 Dec 2026: 205 of 4,025 circuits, on 114 processors) and confirmed with eval() on
# every input. They belong to other TapeOut projects; ChipSchool only reads them.
SCAN = dict(date="2 Dec 2026", circuits=4025, passing=205, cpus=114)
EXAMPLES = [
    ("not", "0x97b60bb5dd99ef0463293404d495bc00ffa5ac82", 2, 1, "ChipSchool, taped out from the lab"),
    ("and", "0x6f74553bae997e896ad76bac27401602a01790e8", 1, 2, "Policy Processor"),
    ("or", "0xb04eb79d1a5eecaabaaff7b77d7c27578ee693ff", 2, 3, "Cerebr"),
    ("xor", "0x839bdd6fa7a66416a609a735e11de5411b98574e", 1, 4, "OnlyTestXLayer"),
    ("half", "0xca6fa40e0b548aba9132f3f5050ee4c4c5eb7340", 2, 5, "SHA-256 IP Core"),
    ("mux", "0x9e2849c04a513fe64db07521cbe52d078d905c0e", 11, 4, "PULSE Financial Indicators"),
    ("full", "0xca6fa40e0b548aba9132f3f5050ee4c4c5eb7340", 1, 9, "SHA-256 IP Core"),
    ("mem", "0x87bfca3494aa228ff589ab9b642143a5e8c8f9a6", 49, 1, "FAB-Genisis"),  # checked with step() over the lab's 7 beats
]

def page_verify():
    opts = "".join(f'<option value="{l["id"]}"{" selected" if l["id"] == "xor" else ""}>{i+1:02d} · {l["name"]}</option>' for i, l in enumerate(LEVELS))
    lname = {l["id"]: (i + 1, l["name"]) for i, l in enumerate(LEVELS)}
    examples = "".join(f'<li><button type="button" data-ex-cpu="{c}" data-ex-id="{cid}" data-ex-lvl="{lv}"><span class="ex-n">{lname[lv][0]:02d}</span><b>{lname[lv][1]}</b><span class="ex-m">{html.escape(nm)} · circuit {cid} · {g} gate{"s" if g > 1 else ""}</span><i class="arr" aria-hidden="true"></i></button></li>' for lv, c, cid, g, nm in EXAMPLES)
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Verify" aria-labelledby="h">
    {disp("Ver", "ify", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Check any circuit on X Layer against a ChipSchool level. The page asks the chain for its output on every input and compares it with the truth table.</p></div>
  </section>
  <section class="sec sec--dark" id="check" data-chapter="Check" data-dark aria-labelledby="ck-h">
    <div class="twocol">
      <div>{disp("Check", "a circuit", tag="h2", id_="ck-h", italic_last=True)}<p class="small fade" style="margin-top:28px">Seven levels are checked with eval() on every input. The 1-bit memory runs with step() over seven beats, passing the latch state from one beat to the next.</p></div>
      <div>
        <form class="form" id="vform" novalidate>
          <div class="field"><label for="cpu">Processor address</label><input id="cpu" name="cpu" autocomplete="off" spellcheck="false" inputmode="text" placeholder="0x…" value="{CPU_ADDR}" aria-describedby="cpu-err"><p class="err" id="cpu-err" hidden>Write the address as 0x followed by 40 hex characters.</p></div>
          <div class="field"><label for="cid">Circuit ID</label><input id="cid" name="cid" inputmode="numeric" autocomplete="off" aria-describedby="cid-err"><p class="err" id="cid-err" hidden>Write the circuit ID as a whole number, like 3.</p></div>
          <div class="field"><label for="lvl">Level to check against</label><select id="lvl" name="lvl">{opts}</select></div>
          <div class="btn-row"><button class="btn" type="submit" style="color:var(--bone)">Check on X Layer <i class="arr" aria-hidden="true"></i></button></div>
        </form>
        <p class="visually-hidden" id="vstatus" role="status"></p>
        <div class="result" id="result" tabindex="-1"></div>
      </div>
    </div>
  </section>
  <section class="sec" id="live" data-chapter="On chain now" aria-labelledby="lv-h">
    <div class="sec-head">{disp("Live", "on X Layer", tag="h2", id_="lv-h", italic_last=True)}<div class="fade"><h3 class="caps">Real circuits, checked for free.</h3><p class="small">On {SCAN["date"]} ChipSchool read all {SCAN["circuits"]:,} circuits on the {SCAN["cpus"]} TapeOut processors that hold one, and {SCAN["passing"]} of them pass one of the seven logic levels. Here is one for each level, plus a 1-bit memory, made by other TapeOut projects. Pick one and X Layer grades it now, with eval(), at no cost.</p></div></div>
    <ol class="examples fade">{examples}</ol>
  </section>
</main>
'''
    return head("Verify a circuit: ChipSchool", "Check any TapeOut circuit on X Layer against a ChipSchool level, input by input.") + rail("Verify") + sheet("verify.html") + body + foot() + end('<script src="js/verify.js"></script>\n')

def page_about():
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="About" aria-labelledby="h">
    {disp("Ab", "out", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">ChipSchool teaches chip design the way chips are made on X Layer: with NAND gates, a netlist and a tape-out that anyone can check.</p></div>
  </section>
  <section class="sec" id="why" data-chapter="Why" aria-labelledby="why-h">
    <div class="twocol">
      {disp("Why", "this", tag="h2", id_="why-h", italic_last=True)}
      <div class="prose fade">
        <h3>Tape-out, without the wait</h3>
        <p>Learning chip design has meant simulators that stop short of a real chip, or shuttle runs that take months and cost real money. TapeOut puts circuits on X Layer, so a student's design can be taped out in one transaction and checked by anyone the same minute.</p>
        <h3>A pass that means something</h3>
        <p>A ChipSchool pass is not a badge we hand out. It is a circuit on chain that gives the right answer to every input, and eval() proves it to whoever asks.</p>
      </div>
    </div>
  </section>
  <section class="sec" id="tour" data-chapter="Three-minute tour" aria-labelledby="tour-h">
    <div class="sec-head">{disp("Three-minute", "tour", tag="h2", id_="tour-h", italic_last=True)}<div class="fade"><h3 class="caps">For judges and first-time visitors.</h3><p class="small">Each step is one click and needs no wallet.</p></div></div>
    <ol class="road fade">
      <li><b>1 · 30 s</b><p><a class="link" href="index.html#lab">Pass level 1 in the lab</a>: wire one NAND gate into a NOT. The grader tries every input and shows the circuit as TAP-02 bytes.</p></li>
      <li><b>2 · 30 s</b><p><a class="link" href="sandbox.html">Draw any circuit in the Sandbox</a> with AND, OR and XOR, and watch it compile to NAND gates only, ready for TapeOut.</p></li>
      <li><b>3 · 45 s</b><p><a class="link" href="verify.html">Check real circuits on X Layer</a>: eval() runs on chain for every input, for free, on circuits already taped out.</p></li>
      <li><b>4 · 30 s</b><p><a class="link" href="decode.html">Decode a netlist</a>: paste TAP-02 hex and get back the gates, schematic and truth table.</p></li>
      <li><b>5 · 45 s</b><p><a class="link" href="teach.html">Make a class assignment</a> and mark answer links offline, then see <a class="link" href="progress.html">progress, XP and the certificate</a>.</p></li>
    </ol>
  </section>
  <section class="sec" id="who" data-chapter="Who it is for" aria-labelledby="who-h">
    <div class="twocol">
      {disp("Who it", "is for", tag="h2", id_="who-h", italic_last=True)}
      <div class="prose fade">
        <h3>Students</h3><p>Anyone curious how a chip works, from school to engineering college. No install, no account, works on a phone and offline once loaded.</p>
        <h3>Teachers and colleges</h3><p>Digital logic is taught in every electronics and computer science course. The Teach page turns ChipSchool into homework a teacher can set and mark in minutes, with no server and no student data collected.</p>
        <h3>Chip companies hiring</h3><p>A certificate links to circuits that eval() can re-check on chain, so a hiring team can confirm the work instead of trusting a PDF.</p>
      </div>
    </div>
  </section>
  <section class="sec" id="model" data-chapter="How it grows" aria-labelledby="md-h">
    <div class="twocol">
      {disp("How it", "grows", tag="h2", id_="md-h", italic_last=True)}
      <div class="prose fade">
        <h3>Free to learn</h3><p>All eight levels, the sandbox, the decoder and onchain checks stay free. They cost nothing to run: the site is static and the checks are read-only calls.</p>
        <h3>Paid where it saves time</h3><p>Planned: class plans for colleges and bootcamps (cohorts, results export, private levels), and sponsored levels written with chip companies looking for talent.</p>
        <h3>Good for X Layer</h3><p>Every tape-out burns transistors bought in BEM and pays the TapeOut fee in OKB, so each student who finishes adds real, useful activity to the chain, not airdrop farming.</p>
      </div>
    </div>
  </section>
  <section class="sec" id="eco" data-chapter="On X Layer" aria-labelledby="eco-h">
    <div class="twocol">
      {disp("On X", "Layer", tag="h2", id_="eco-h", italic_last=True)}
      <div class="prose fade">
        <h3>TapeOut</h3><p>Built on it end to end: the lab writes TAP-02 netlists, tapes them out with the live fee, and grades them with eval().</p>
        <h3>DeWEB</h3><p>The site makes no outside requests (fonts and libraries are bundled), so it can be hosted on chain as it is.</p>
        <h3>TapeSend</h3><p>Planned: a message to your circuit when it passes a level.</p>
      </div>
    </div>
  </section>
  <section class="sec sec--dark" id="road" data-chapter="Roadmap" data-dark aria-labelledby="rd-h">
    <div class="sec-head">{disp("Road", "map", tag="h2", id_="rd-h")}<div class="fade"><h3 class="caps">Built for X Layer TapeOut Accelerate.</h3><p class="small">ChipSchool is an entry in the OKX Build X series, December 2026.</p></div></div>
    <ol class="road fade" style="color:var(--bone)">
      <li><b class="now">Now</b><p>Eight levels in the browser lab, graded on every input, with each circuit written as TAP-02 bytes. Free onchain checks with eval(), shown on {SCAN["passing"]} real circuits already on X Layer.</p></li>
      <li><b class="now">Now</b><p>The ChipSchool processor is live on X Layer mainnet at <span class="mono" style="word-break:break-all">{CPU_ADDR}</span>. Tape a passed circuit out from the lab with your wallet, and eval() checks it on chain.</p></li>
      <li><b>Next</b><p>The site on DeWEB, and a TapeSend message to your circuit when it passes.</p></li>
      <li><b>Later</b><p>More levels: counters, a 4-bit adder and a small ALU built by reusing your own taped-out circuits.</p></li>
    </ol>
  </section>
  <section class="sec" id="credits" data-chapter="Credits" aria-labelledby="cr-h">
    <div class="twocol">
      {disp("Cred", "its", tag="h2", id_="cr-h")}
      <div class="prose fade">
        <p>Type: Bodoni Moda, Montserrat and JetBrains Mono, under the SIL Open Font License (files in /fonts).</p>
        <p>Code: three.js and anime.js, under the MIT License.</p>
        <p>The TAP-02 netlist format follows TapeOut's specification; the open-source TapeSynth project (MIT) was the reference for its byte layout.</p>
      </div>
    </div>
  </section>
</main>
'''
    return head("About: ChipSchool", "Why ChipSchool exists, what is built and what comes next.") + rail("About") + sheet("about.html") + body + foot() + end()

def page_privacy():
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Privacy" aria-labelledby="h">
    {disp("Priv", "acy", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">No accounts, no cookies, no analytics.</p></div>
  </section>
  <section class="sec" data-chapter="What we keep" aria-label="What we keep">
    <div class="prose fade">
      <h3>Your lab progress</h3><p>The circuits you build, the levels and challenges you pass, their dates, and the name you type on the Progress page are saved in your own browser (localStorage). They never leave your device unless you tape a circuit out or share a link. Clear my progress, on the Progress page, deletes them. The Sandbox keeps its own last circuit, which Clear in the Sandbox removes.</p>
      <h3>Links you share</h3><p>A circuit link carries the circuit. A certificate link carries the name, date and gate counts written on it, so anyone you send it to can read them. ChipSchool keeps no copy.</p>
      <h3>Checks on X Layer</h3><p>The Verify page sends the processor address and circuit ID you type to a public X Layer node, to ask for the circuit's outputs. Nothing else is sent.</p>
      <h3>Tape-out</h3><p>A tape-out is a transaction from your own wallet. Like every transaction on X Layer, it is public.</p>
    </div>
  </section>
</main>
'''
    return head("Privacy: ChipSchool", "What ChipSchool keeps: your lab progress, in your own browser.") + rail("Privacy") + sheet("") + body + foot() + end()

def page_processor():
    """Owner-only tool, not in the menu: creates the ChipSchool processor through the TapeOut factory.
    The owner's wallet signs; the page only prepares the calls."""
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Processor" aria-labelledby="h">
    {disp("Pro", "cessor", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Creates the ChipSchool processor on X Layer through the TapeOut factory. Your wallet shows and signs each call.</p></div>
  </section>
  <section class="sec sec--dark" id="make" data-chapter="Create" data-dark aria-labelledby="mk-h">
    <div class="twocol">
      <div>{disp("Create", "it once", tag="h2", id_="mk-h", italic_last=True)}<p class="small fade" style="margin-top:28px">createCPU(name, symbol, story, supply cap, mint price). The factory takes its deploy fee in BEM, so the wallet approves BEM first. When it is done, put the new address in CPU_ADDR in build.py and rebuild.</p></div>
      <div>
        <form class="form" id="pform" novalidate>
          <div class="field"><label for="pname">Name</label><input id="pname" name="pname" value="ChipSchool" autocomplete="off"></div>
          <div class="field"><label for="psym">Symbol</label><input id="psym" name="psym" value="CHIP" autocomplete="off"></div>
          <div class="field"><label for="pstory">Story</label><input id="pstory" name="pstory" value="Chip design lessons. One circuit per passed level." autocomplete="off"></div>
          <div class="field"><label for="pcap">Transistor supply cap</label><input id="pcap" name="pcap" inputmode="numeric" value="210000" autocomplete="off"></div>
          <div class="field"><label for="pprice">Mint price per transistor, in BEM</label><input id="pprice" name="pprice" inputmode="decimal" value="0" autocomplete="off"></div>
          <div class="btn-row"><button class="btn" type="submit" style="color:var(--bone)">Create with my wallet <i class="arr" aria-hidden="true"></i></button></div>
        </form>
        <div class="result" id="presult" aria-live="polite"></div>
      </div>
    </div>
  </section>
</main>
'''
    return (head("Create the processor: ChipSchool", "Owner tool: create the ChipSchool processor through the TapeOut factory on X Layer.", '<meta name="robots" content="noindex">\n')
            + rail("Processor") + sheet("") + body + foot() + end('<script src="js/processor.js"></script>\n'))

def page_404():
    body = f'''<main id="main">
  <section class="lost" data-first data-chapter="Not found" aria-labelledby="h">
    {disp("404", id_="h")}
    <p class="lede fade" style="margin:0 auto">This page is not on the chip.</p>
    <p class="fade"><a class="btn btn--fill" href="index.html">Back to ChipSchool <i class="arr" aria-hidden="true"></i></a></p>
  </section>
</main>
'''
    return head("Not found: ChipSchool", "This page does not exist. ChipSchool teaches chip design from one NAND gate, with eight levels graded on X Layer.") + rail("Not found") + sheet("") + body + end()

# ---------------- small schematic drawn at build time (gates page recipes) ----------------
def mini_sch(gates, ins):
    n = len(ins); total = 2 + n; depth = {i: 0 for i in range(total)}
    for i, g in enumerate(gates): depth[total + i] = 1 + max(depth[g[0]], depth[g[1]])
    cols = max(depth.values()) + 1; by = [[] for _ in range(cols)]
    for i in range(2, total + len(gates)): by[depth[i]].append(i)
    W = 320; colw = (W - 40) / max(1, cols - .2); H = max(150, max(len(c) for c in by) * 52 + 30)
    pos = {}
    for ci, ids in enumerate(by):
        for k, i in enumerate(ids): pos[i] = (24 + ci * colw, H / (len(ids) + 1) * (k + 1))
    w = []; parts = []
    def cv(s, d, dy):
        (x1, y1), (x2, y2) = pos[s], pos[d]; x1 += 8 if s < total else 44; x2 -= 4; y2 += dy; mx = (x1 + x2) / 2
        return f'<path class="w" d="M{x1:.0f} {y1:.0f} C{mx:.0f} {y1:.0f} {mx:.0f} {y2:.0f} {x2:.0f} {y2:.0f}"/>'
    for i, (a, b) in enumerate(gates): w += [cv(a, total + i, -7), cv(b, total + i, 7)]
    for i in range(2, total):
        x, y = pos[i]; parts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="5"/><text x="{x-10:.0f}" y="{y+4:.0f}" text-anchor="end">{ins[i-2]}</text>')
    for i in range(len(gates)):
        x, y = pos[total + i]; last = i == len(gates) - 1
        parts.append(f'<path class="g{" out" if last else ""}" d="M{x-4:.0f} {y-14:.0f} h16 a14 14 0 0 1 0 28 h-16 z"/><circle class="b" cx="{x+31:.0f}" cy="{y:.0f}" r="3"/>' + (f'<path class="w out" d="M{x+34:.0f} {y:.0f} h22"/><text x="{x+60:.0f}" y="{y+4:.0f}">Y</text>' if last else ''))
    return f'<svg class="mini" viewBox="0 0 {W+30} {H:.0f}" aria-hidden="true">{"".join(w)}{"".join(parts)}</svg>'

def page_gates():
    recipes = [("NOT", ["A"], [(2, 2)], "NAND(A, A)", "not"), ("AND", ["A", "B"], [(2, 3), (4, 4)], "NOT(NAND(A, B))", "and"),
               ("OR", ["A", "B"], [(2, 2), (3, 3), (4, 5)], "NAND(NOT A, NOT B)", "or"), ("XOR", ["A", "B"], [(2, 3), (2, 4), (3, 4), (5, 6)], "four NANDs, g1 shared", "xor")]
    cards = "".join(f'''<li class="recipe fade"><div class="recipe__top"><h3>{n}</h3><span>{len(g)} NAND</span></div>{mini_sch(g, i)}<p>{f}</p><a class="link" href="index.html#lab" data-open-level="{lid}">Build {n} in the lab</a></li>''' for n, i, g, f, lid in recipes)
    tt = "".join(f'<tr data-a="{a}" data-b="{b}"><td>{a}</td><td>{b}</td><td class="o">{1-(a&b)}</td></tr>' for a in (0, 1) for b in (0, 1))
    cm = "".join(f'<tr><td>{a}</td><td>{b}</td><td>{"on" if not a else "off"} · {"on" if not b else "off"}</td><td>{"on" if a and b else "off"}</td><td class="o{" one" if 1-(a&b) else ""}">{1-(a&b)}</td></tr>' for a in (0, 1) for b in (0, 1))
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Gates" aria-labelledby="h">
    {disp("Two", "parts", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Every circuit on TapeOut is built from two parts: NAND computes and LATCH remembers. Flip their inputs on the bench and watch the transistors inside switch.</p><a class="btn btn--fill" href="#bench">Open the bench <i class="arr" aria-hidden="true"></i></a></div>
  </section>
{chapter_card("I", [("The", 0), ("Be", 1.8), ("nch", 3.6)], "Drag to turn it. Click a pin, or the buttons, to flip an input from 0 to 1.", "card-bench", "The bench")}
  <section class="bench" id="bench" data-bench data-dark data-chapter="The bench" aria-labelledby="bench-h">
    <div class="bench__stage" data-gates3d data-cursor="Drag"></div>
    <div class="bench__ui">
      <h2 class="bench__h" id="bench-h">The bench</h2>
      <div class="bench__tabs" role="tablist" aria-label="Part on the bench">
        <button type="button" role="tab" data-tab="nand" aria-controls="pn-nand" id="tb-nand">NAND</button>
        <button type="button" role="tab" data-tab="latch" aria-controls="pn-latch" id="tb-latch">LATCH</button>
      </div>
      <div data-panel="nand" role="tabpanel" id="pn-nand" aria-labelledby="tb-nand">
        <p class="small">Y is 0 only when A and B are both 1. Through the glass: the top pair of transistors pulls Y up when either input is 0, the bottom pair pulls it down only when both are 1.</p>
        <div class="bench__ins"><button type="button" data-in="a">A <b>1</b></button><button type="button" data-in="b">B <b>0</b></button><span class="bench__out" aria-live="polite">Y <b data-out="y">1</b></span></div>
        <table class="bench__tt"><thead><tr><th>A</th><th>B</th><th class="o">Y</th></tr></thead><tbody>{tt}</tbody></table>
        <p class="bench__auto">Playing the truth table. Press an input to take over.</p>
      </div>
      <div data-panel="latch" role="tabpanel" id="pn-latch" aria-labelledby="tb-latch" hidden>
        <p class="small">A LATCH holds one bit. On each beat, Q becomes what D was, and keeps it until the next beat.</p>
        <div class="bench__ins"><button type="button" data-in="d">D <b>1</b></button><button type="button" class="bench__beat" data-beat>Next beat</button><span class="bench__out" aria-live="polite">Q <b data-out="q">0</b></span></div>
        <p class="caps bench__histh">Last eight beats · beat <span data-beatno>0</span></p>
        <ol class="bench__hist" aria-label="D and Q on the last eight beats"></ol>
      </div>
    </div>
  </section>

  <section class="sec" id="enough" data-chapter="NAND is enough" aria-labelledby="en-h">
    <div class="sec-head">{disp("One", "gate", "for all", tag="h2", id_="en-h", italic_last=True)}<div class="fade"><h3 class="caps">Any logic, from NAND alone.</h3><p class="small">NAND is universal: wire enough of them together and you get every other gate. These are the first four you will build.</p></div></div>
    <ol class="recipes">{cards}</ol>
  </section>

  <section class="sec sec--dark" id="cmos" data-chapter="Inside NAND" data-dark aria-labelledby="cm-h">
    <div class="twocol">
      <div>{disp("Four", "switches", tag="h2", id_="cm-h", italic_last=True)}<p class="small fade" style="margin-top:28px">A NAND gate in silicon is four transistors. The table shows which pair conducts for each input.</p></div>
      <div class="fade">
        <table class="tt tt--wide"><thead><tr><th>A</th><th>B</th><th>Top pair (to 1)</th><th>Bottom pair (to 0)</th><th class="o">Y</th></tr></thead><tbody>{cm}</tbody></table>
        <p class="small" style="margin-top:24px;max-width:52ch">The top two sit side by side, so either one can pull Y up to 1. The bottom two sit in a line, so both must conduct to pull Y down to 0. That is NAND.</p>
      </div>
    </div>
  </section>

  <section class="cta-sec" data-chapter="Build" aria-labelledby="cta-h">
    {disp("Wire them", "yourself", tag="h2", id_="cta-h", italic_last=True)}
    <p class="fade"><a class="btn btn--fill" href="index.html#lab">Open the lab <i class="arr" aria-hidden="true"></i></a> <a class="btn" href="decode.html">Read a netlist <i class="arr" aria-hidden="true"></i></a></p>
  </section>
</main>
'''
    return head("Gates: NAND and LATCH in 3D · ChipSchool", "The two parts every TapeOut circuit is made of, on a 3D bench: flip NAND's inputs, step a LATCH, and see the transistors switch.") + rail("Gates") + sheet("gates.html") + body + foot() + end('<script src="js/gates.js"></script>\n<script type="module" src="js/gates3d.js"></script>\n')

# The packages on the Chips page. Sizes and pitches are the common JEDEC-style values for each package.
CHIPS = [
    dict(id="dip14", tab="DIP-14", name="74HC00", line="Dual in-line · through-hole", pins="14", pitch=2.54, body="19.3 × 6.35 mm",
         link="Four NAND gates in one package: the same four you wire for XOR in level 4. Logic like this has shipped in DIPs since the 1960s."),
    dict(id="soic14", tab="SOIC-14", name="74HC00", line="Small outline · surface mount", pins="14", pitch=1.27, body="8.65 × 3.9 mm",
         link="The same four NANDs at half the pitch. Gull-wing leads sit on the board's surface instead of going through it."),
    dict(id="tqfp44", tab="TQFP-44", name="ChipSchool CS‑01", line="Thin quad flat pack · illustrative", pins="44", pitch=0.8, body="10 × 10 mm",
         link="The chip of our story: the circuits you pass in the lab, taped out on X Layer. Leads on all four sides make room for more pins."),
    dict(id="qfn32", tab="QFN-32", name="QFN-32", line="Quad flat no-lead", pins="32 + pad", pitch=0.5, body="5 × 5 mm",
         link="No legs at all: pads on the edges and a large pad underneath that carries heat into the board. Small and fast."),
    dict(id="bga64", tab="BGA-64", name="BGA-64", line="Ball grid array", pins="64", pitch=0.8, body="9 × 9 mm",
         link="The connections move under the chip as a grid of solder balls, so pins grow with the area, not the edge. Processors live here."),
    dict(id="inside", tab="Inside", name="Inside a package", line="Die, bond wires, lead frame", pins="44", pitch=0.8, body="die 3.4 × 3.4 mm",
         link="Under the mould: a silicon die on a copper paddle, its pads tied to the leads by gold wires thinner than a hair. The die is where the NANDs are."),
]

# the 74HC00's real pinout, pins 1-7 down the left, 14-8 down the right
PINOUT_7400 = [("1A", "VCC"), ("1B", "4B"), ("1Y", "4A"), ("2A", "4Y"), ("2B", "3B"), ("2Y", "3A"), ("GND", "3Y")]
CHIP_LAYOUT = {"tqfp44": "11 · 11 · 11 · 11 leads, gull-wing", "qfn32": "8 · 8 · 8 · 8 pads, exposed pad below",
               "bga64": "8 × 8 balls, A1 to H8", "inside": "44 gold wires, die to lead frame"}

def chip_term(c, on):
    """The spec card as a terminal session: an inspect command, its fields, a pinout where one is real, and a note."""
    e = html.escape
    row = lambda k, v: f'<span class="tc__l"><span class="tc__k">{k:<9}</span>{e(str(v))}</span>'
    lines = [f'<span class="tc__l tc__cmd"><span class="tc__p">$</span> chipschool inspect {c["id"]}</span>',
             row("part", c["name"]), row("package", c["tab"]), row("type", c["line"]), row("pins", c["pins"]),
             row("pitch", f'{c["pitch"]} mm'), row("body", c["body"])]
    if c["id"] in ("dip14", "soic14"):
        pin = ['<span class="tc__l tc__dim">           ┌───∪───┐</span>']
        for i, (l, r) in enumerate(PINOUT_7400):
            mid = " 74HC00" if i == 3 else "       "
            pin.append(f'<span class="tc__l tc__pin"><span class="tc__k">{l:>8}</span> {i+1:>2}│{mid}│{14-i:<2} <span class="tc__k">{r}</span></span>')
        pin.append('<span class="tc__l tc__dim">           └───────┘</span>')
        lines += ['<span class="tc__l"> </span>'] + pin
    else:
        lines.append(row("layout", CHIP_LAYOUT.get(c["id"], "")))
    lines += ['<span class="tc__l"> </span>', f'<span class="tc__l tc__note"># {e(c["link"])}</span>',
              '<span class="tc__l tc__cmd"><span class="tc__p">$</span> <i class="tc__cur"></i></span>']
    return f'<pre class="tc__body" data-term="{c["id"]}"{"" if on else " hidden"}>{"".join(lines)}</pre>'

def page_chips():
    tabs = "".join(f'<button type="button" role="tab" id="tab-{c["id"]}" aria-controls="chipCard" aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}" data-chip="{c["id"]}"><span>{i+1:02d}</span>{c["tab"]}</button>' for i, c in enumerate(CHIPS))
    first = CHIPS[0]
    terms = "".join(chip_term(c, i == 0) for i, c in enumerate(CHIPS))
    # pins drawn to scale along 10 mm, one row per pitch
    rows = ""
    for c in sorted({(c["pitch"], c["tab"].split("-")[0] if c["id"] != "inside" else "") for c in CHIPS if c["id"] != "inside"}, reverse=True):
        p, nm = c; k = 30; n = int(10 / p) + 1
        bars = "".join(f'<rect x="{i * p * k:.1f}" y="0" width="{max(2.0, p * k * .45):.1f}" height="36" rx="1"/>' for i in range(n))
        rows += f'<li><div class="pitch__name"><b>{p:g} mm</b><span>{nm}</span></div><svg viewBox="0 -2 {10 * k + 8} 40" role="img" aria-label="{n} pins along 10 mm at {p:g} mm pitch" preserveAspectRatio="xMinYMid meet">{bars}</svg><span class="pitch__n">{n} in 10 mm</span></li>'
    body = f'''<main id="main">
  <section class="chips" id="showroom" data-first data-dark data-chapter="Chips" aria-labelledby="h">
    <div class="chips__stage" data-chips3d data-start="{first["id"]}" data-cursor="Drag"></div>
    <div class="chips__head">{disp("The", "chips", id_="h", italic_last=True)}<p class="chips__lede">Six real packages, built to size. Every one holds the same idea you wire in the lab: gates, joined by wires, reaching the world through pins.</p></div>
    <div class="chips__card" id="chipCard" role="tabpanel" aria-labelledby="tab-{first["id"]}">
      <div class="tc__bar" aria-hidden="true"><i></i><i></i><i></i><span>chipschool — inspect</span></div>
      {terms}
    </div>
    <div class="chips__tabs" id="chipTabs" role="tablist" aria-label="Package">{tabs}</div>
    <p class="chips__hint" aria-hidden="true"><i></i>Drag to turn</p>
  </section>

  <section class="sec" id="pitch" data-chapter="Pitch" aria-labelledby="pt-h">
    <div class="sec-head">{disp("Closer", "together", tag="h2", id_="pt-h", italic_last=True)}<div class="fade"><h3 class="caps">The same 10 mm, five packages.</h3><p class="small">Pitch is the distance from one pin to the next. As it shrinks, more of a chip's gates can reach the board.</p></div></div>
    <ol class="pitch fade">{rows}</ol>
  </section>

  <section class="cta-sec" data-chapter="Build" aria-labelledby="cta-h">
    {disp("Fill one", "yourself", tag="h2", id_="cta-h", italic_last=True)}
    <p class="fade"><a class="btn btn--fill" href="index.html#lab">Open the lab <i class="arr" aria-hidden="true"></i></a> <a class="btn" href="gates.html">See a NAND inside <i class="arr" aria-hidden="true"></i></a></p>
  </section>
</main>
'''
    lazy = '''<script type="module">
/* the showroom loads once its stage is near and the page has settled, and not on a data-saving connection */
const st=document.querySelector('[data-chips3d]');
if(st&&!(navigator.connection&&navigator.connection.saveData)){const go=()=>{const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){o.disconnect();(('requestIdleCallback' in window)?requestIdleCallback:setTimeout)(()=>import('./js/chips3d.js'),{timeout:800})}},{rootMargin:'50% 0px'});o.observe(st)};document.readyState==='complete'?go():addEventListener('load',go,{once:true})}
</script>
'''
    return head("Chips: six IC packages in 3D · ChipSchool", "A 3D studio of six real chip packages built to size, from a DIP-14 with four NAND gates to a BGA and the die inside, with their pins and pitch.") + rail("Chips") + sheet("chips.html") + body + foot() + end('<script src="js/chips.js"></script>\n' + lazy)

SANDBOX_GATES = [("AND", 2), ("OR", 3), ("NOT", 1), ("NAND", 1), ("NOR", 4), ("XOR", 4), ("XNOR", 5)]   # gate, NANDs it compiles to

def page_sandbox():
    pal = "".join(f'<button type="button" class="sbx-part" data-add="{t}" title="Click to add, or drag onto the canvas"><b>{t}</b><small>{n} NAND{"s" if n > 1 else ""}</small></button>' for t, n in SANDBOX_GATES)
    body = f'''<main id="main">
  <section class="page-hero sbx-hero" data-first data-chapter="Sandbox" aria-labelledby="h">
    {disp("Sand", "box", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Seven gates, no levels, no rules but logic. Wire anything you like and watch it run, then see it compiled to the NAND gates a TapeOut processor actually stores.</p><a class="btn btn--fill" href="#sbx">Open the sandbox <i class="arr" aria-hidden="true"></i></a></div>
  </section>
  <section class="sbx" id="sbx" data-chapter="Sandbox" data-dark aria-labelledby="sbx-h" tabindex="-1">
    <h2 class="visually-hidden" id="sbx-h">The sandbox</h2>
    <div class="sbx-bar">
      <div class="sbx-pal" role="group" aria-label="Gates">{pal}</div>
      <div class="sbx-ctl">
        <span class="sbx-count">Inputs <button type="button" id="sbxInMinus" aria-label="One input fewer">−</button><b id="sbxIn">2</b><button type="button" id="sbxInPlus" aria-label="One more input">+</button></span>
        <span class="sbx-count">Outputs <button type="button" id="sbxOutMinus" aria-label="One output fewer">−</button><b id="sbxOut">1</b><button type="button" id="sbxOutPlus" aria-label="One more output">+</button></span>
        <button type="button" id="sbxUndo" title="Undo (Ctrl+Z)">Undo</button><button type="button" id="sbxRedo" title="Redo (Ctrl+Shift+Z)">Redo</button><button type="button" id="sbxClear">Clear</button><button type="button" id="sbxShare">Copy link</button>
      </div>
    </div>
    <div class="sbx-body">
      <div class="sbx-canvas"><svg id="sbxSvg" role="img" aria-label="Your circuit. Click a switch to flip it, drag from a right side to a left side to wire, drag gates to move them."></svg><p class="sbx-say" id="sbxSay" role="status">Click a switch to flip it. Drag from a gate's right side to another's left side to wire them.</p></div>
      <aside class="sbx-side">
        <h3 class="caps">Truth table</h3><div id="sbxTT"></div>
        <h3 class="caps">On TapeOut</h3><div id="sbxNand" class="sbx-nand"></div>
      </aside>
    </div>
  </section>
  <section class="sec" id="why-nand" data-chapter="Why NAND" aria-labelledby="wn-h">
    <div class="twocol">
      {disp("Why it", "compiles", tag="h2", id_="wn-h", italic_last=True)}
      <div class="prose fade">
        <h3>One gate is enough</h3><p>Every gate here can be built from NAND alone, so a TapeOut processor only needs NAND (and LATCH for memory). The Sandbox swaps each gate for its NAND recipe: NOT is one, AND two, OR three, NOR and XOR four, XNOR five.</p>
        <h3>Checked, not trusted</h3><p>After compiling, the Sandbox runs the NAND netlist on every input and compares it with your circuit, so the bytes it shows do what you built.</p>
        <p><a class="btn" href="index.html#lab">Learn it in the lab <i class="arr" aria-hidden="true"></i></a></p>
      </div>
    </div>
  </section>
</main>
'''
    return head("Sandbox: any gate, compiled to NAND · ChipSchool", "Wire AND, OR, NOT, NAND, NOR, XOR and XNOR freely, watch the circuit run, and see it compiled and checked as a TapeOut TAP-02 NAND netlist.") + rail("Sandbox") + sheet("sandbox.html") + body + foot() + end('<script src="js/sandbox.js"></script>\n')

def page_decode():
    pres = "".join(f'<button type="button" data-pre="{k}" aria-pressed="false">{n}</button>' for k, n in [("not", "NOT"), ("and", "AND"), ("or", "OR"), ("xor", "XOR"), ("half", "Half adder"), ("mux", "Multiplexer"), ("full", "Full adder"), ("mem", "1-bit memory")])
    body = f'''<main id="main">
  <section class="page-hero d-hero" data-first data-chapter="Decoder" aria-labelledby="h">
    <div class="d-hero__3d" data-bytes3d aria-hidden="true"></div>
    {disp("De", "code", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Paste any TAP-02 netlist and read it back as gates: every byte, what each gate reads, a drawn schematic and the full truth table.</p><a class="btn btn--fill" href="#decoder">Decode a netlist <i class="arr" aria-hidden="true"></i></a></div>
  </section>

  <section class="sec sec--dark tool" id="decoder" data-chapter="Decoder" data-dark aria-labelledby="dc-h">
    <h2 class="tool__h" id="dc-h">TAP-02 decoder</h2>
    <div class="tool__grid">
      <div class="tool__in">
        <form class="form" id="dform" novalidate>
          <div class="field"><label for="dhex">Netlist bytes, in hex</label><textarea id="dhex" rows="7" spellcheck="false" autocomplete="off" aria-describedby="derr"></textarea></div>
          <div class="tool__row">
            <div class="field"><label for="din">Inputs</label><input id="din" type="number" min="1" max="16" value="2" inputmode="numeric"></div>
            <div class="field"><label for="dout">Outputs</label><input id="dout" type="number" min="1" max="16" value="1" inputmode="numeric"></div>
          </div>
          <p class="err" id="derr" role="alert" hidden></p>
          <div class="btn-row"><button class="btn" type="submit" style="color:var(--bone)">Decode <i class="arr" aria-hidden="true"></i></button></div>
        </form>
        <p class="caps tool__ph">Load a level's answer</p>
        <div class="presets">{pres}</div>
        <p class="small tool__note">The link in your address bar keeps the circuit, so you can send it to someone.</p>
      </div>
      <div class="tool__out" id="dout-area" aria-live="polite">
        <div class="dstats" id="dstats"></div>
        <div class="dsch-wrap"><svg class="dsch" id="dsch" role="img" aria-label="Schematic of the decoded circuit"></svg></div>
        <p class="caps">Bytes</p>
        <div class="dbytes" id="dbytes"></div>
        <div class="dtwo"><div><p class="caps">Gates</p><table class="dlist" id="dlist"></table></div><div><p class="caps">Truth table</p><div id="dtt"></div></div></div>
      </div>
    </div>
  </section>

  <section class="sec" id="by-hand" data-chapter="By hand" aria-labelledby="bh-h">
    <div class="twocol">
      {disp("By", "hand", tag="h2", id_="bh-h", italic_last=True)}
      <div class="prose fade">
        <h3>Read the first byte</h3><p>00 starts a NAND, which takes 7 bytes. 01 starts a LATCH, which takes 4.</p>
        <h3>Then the signals</h3><p>Each signal is a 3-byte number. 0 and 1 are the constants, then come the inputs, then one number for each gate, in order.</p>
        <h3>The last gates are the pins</h3><p>With one output, the last gate is the output. With two, the last two are, in order.</p>
        <p><a class="btn" href="how-it-works.html">The whole format <i class="arr" aria-hidden="true"></i></a></p>
      </div>
    </div>
  </section>
</main>
'''
    return head("TAP-02 decoder · ChipSchool", "Paste a TapeOut TAP-02 netlist and read it as gates: bytes, a drawn schematic and the truth table.") + rail("Decoder") + sheet("decode.html") + body + foot() + end('<script src="js/decode.js"></script>\n<script type="module" src="js/bytes3d.js"></script>\n')

def page_stack():
    steps = [(0, "", "Four layers", "A ChipSchool circuit passes through four places on its way from your screen to X Layer. Scroll to take them apart."),
             (.26, "01", "The lab", "You build the circuit and grade it in your browser. Nothing leaves your device until you tape it out."),
             (.395, "02", "TAP-02", "The lab writes the circuit as bytes: 7 for each NAND and 4 for each LATCH, in the order the gates run."),
             (.53, "03", "The processor", "tapeout() sends those bytes to a TapeOut processor contract. It stores the circuit and gives it an ID."),
             (.665, "04", "X Layer", "The processor lives on X Layer, chain 196, so the circuit is as public and lasting as any transaction there."),
             (.8, "05", "Down, then up", "Tape-out goes down once, from your wallet. eval() comes back up as often as anyone asks, for free.")]
    lis = "".join(f'<li data-from="{f}">' + (f'<span class="n">{n}</span>' if n else '<span class="n">—</span>') + f'<h3>{t}</h3><p>{d}</p></li>' for f, n, t, d in steps)
    rows = [("Build the circuit", "Your browser", "Free", "lab"), ("Grade it on every input", "Your browser", "Free", "lab"), ("Write TAP-02 bytes", "Your browser", "Free", "lab"),
            ("Mint transistor tokens", "X Layer", "Protocol fee + mint price × gates, in BEM", "chain"), ("tapeout()", "X Layer", "Tape-out fee, in OKB", "chain"), ("eval() for every input", "X Layer", "Free (a read call)", "chain")]
    tr = "".join(f'<tr class="where-{c}"><td>{a}</td><td><i></i>{b}</td><td>{d}</td></tr>' for a, b, d, c in rows)
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Stack" aria-labelledby="h">
    {disp("The", "stack", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Where a ChipSchool circuit lives, layer by layer: from the lab in your browser to a processor contract on X Layer, and back again when someone checks it.</p><a class="btn btn--fill" href="#layers">Take it apart <i class="arr" aria-hidden="true"></i></a></div>
  </section>
  <section class="inside inside--stack" id="layers" data-inside data-stack data-dark data-chapter="Layers" aria-labelledby="layers-h">
    <div class="inside__pin">
      <div class="inside__stage" data-stack3d data-cursor="Scroll"></div>
      <h2 class="inside__h" id="layers-h">Four layers, <i>one circuit</i></h2>
      <ol class="inside__steps">{lis}</ol>
      <div class="inside__meter" aria-hidden="true"><i></i></div>
    </div>
  </section>
  <section class="sec" id="who" data-chapter="Who runs what" aria-labelledby="who-h">
    <div class="sec-head">{disp("Who runs", "what", tag="h2", id_="who-h", italic_last=True)}<div class="fade"><h3 class="caps">Free until you tape out.</h3><p class="small">Learning costs nothing. Only the calls that write to X Layer cost anything: BEM for the transistors, OKB for the tape-out fee, both from your own wallet. Read from the chain on 4 Dec 2026: one mint is 0.01 BEM (transistors on new processors are free beyond that), one tape-out is 0.0013 OKB, and gas is well under 0.0001 OKB a call.</p></div></div>
    <table class="where fade"><thead><tr><th>Step</th><th>Where it runs</th><th>Cost</th></tr></thead><tbody>{tr}</tbody></table>
  </section>
  <section class="cta-sec cta-sec--dark" data-dark data-chapter="Next" aria-labelledby="cta-h">
    {disp("Check one", "yourself", tag="h2", id_="cta-h", italic_last=True)}
    <p class="fade"><a class="btn btn--fill" href="verify.html">Verify a circuit <i class="arr" aria-hidden="true"></i></a> <a class="btn" href="how-it-works.html" style="color:var(--bone)">Contracts and calls <i class="arr" aria-hidden="true"></i></a></p>
  </section>
</main>
'''
    return head("The stack: from the lab to X Layer · ChipSchool", "The four layers a ChipSchool circuit passes through, in 3D: the lab, TAP-02, the TapeOut processor and X Layer.") + rail("Stack") + sheet("stack.html") + body + foot() + end('<script type="module" src="js/stack3d.js"></script>\n')

TEACH = {"not": ("If a NAND's two inputs are the same wire, what does it do to a 1?", 20), "and": ("NAND means “not AND”. What undoes a “not”?", 25),
         "or": ("When is “A or B” false? Say it with only “not” and “and”.", 30), "xor": ("Try XOR with three NANDs. Why does it need a fourth?", 40),
         "half": ("Add 1 + 1 in binary. Which two bits come out?", 40), "mux": ("A railway switch sends a train down one of two tracks. Which input is the switch?", 40),
         "full": ("Chain two half adders. Where does the extra carry go?", 60), "mem": ("What does a circuit need to give back last beat's value?", 30)}

MEM_SEQ = [1, 0, 1, 1, 0, 0, 1]   # the 1-bit memory's beats; js/lab.js and js/verify.js use the same (tests check)

def level_data():
    """Everything the marking tool needs to grade a circuit offline: inputs, outputs, best, and the wanted outputs."""
    out = []
    for l in LEVELS:
        d = dict(id=l["id"], name=l["name"], ins=len(l["ins"]), outs=len(l["outs"]), best=l["best"])
        if l["f"] is None:
            d["seq"] = MEM_SEQ
        else:
            n = len(l["ins"])
            d["want"] = [l["f"]([(x >> (n - 1 - i)) & 1 for i in range(n)]) for x in range(1 << n)]
        out.append(d)
    return json.dumps(out, separators=(",", ":"))

BADGES = [
    ("first", "First light", "Pass any level."),
    ("not", "Inverter", "Pass level 1, NOT."),
    ("half", "Halfway", "Pass four levels."),
    ("full", "Adder", "Pass the full adder."),
    ("mem", "Memory", "Pass the 1-bit memory."),
    ("min", "Minimalist", "Pass all eight with the fewest gates."),
    ("ch", "Challenger", "Finish all sixteen challenges."),
    ("streak", "On a roll", "Work in the lab three days in a row."),
    ("daily", "Daily", "Finish a daily challenge on its day."),
]

def page_progress():
    badges = "".join(f'<li class="badge" data-badge="{k}"><span class="badge__mark" aria-hidden="true"></span><b>{n}</b><small>{d}</small><span class="visually-hidden" data-badge-state>not earned yet</span></li>' for k, n, d in BADGES)
    body = f'''<main id="main" data-progress-page data-levels="{html.escape(level_data())}">
  <section class="page-hero pg-hero" data-first data-chapter="Progress" aria-labelledby="h">
    {disp("Your", "progress", id_="h", italic_last=True)}
    <div class="fade">
      <p class="pg-local"><i aria-hidden="true"></i>Local profile · kept in this browser only, never sent anywhere</p>
      <div class="field pg-name"><label for="pgName">Your name</label><input id="pgName" maxlength="40" autocomplete="name" placeholder="Used on your certificate"></div>
      <a class="btn btn--fill" id="pgContinue" href="index.html#lab">Continue learning <i class="arr" aria-hidden="true"></i></a>
    </div>
  </section>

  <section class="sec sec--dark pg-board" data-chapter="Board" data-dark aria-label="Your numbers">
    <dl class="pg-stats">
      <div><dt>XP</dt><dd data-stat="xp">0</dd></div>
      <div><dt>Levels passed</dt><dd><span data-stat="passed">0</span><small> / 8</small></dd></div>
      <div><dt>Fewest gates</dt><dd><span data-stat="fewest">0</span><small> / 8</small></dd></div>
      <div><dt>Challenges</dt><dd><span data-stat="ch">0</span><small> / 16</small></dd></div>
      <div><dt>Day streak</dt><dd data-stat="streak">0</dd></div>
    </dl>
    <p class="pg-rank">Rank: <b data-stat="rank">Just arrived</b></p>
    <details class="pg-how"><summary>How XP is counted</summary><p>100 for each level passed, 50 more when it passes with the fewest gates, and 25 for each challenge. Everything is worked out from what you have done in the lab in this browser; nothing is made up, and there is no leaderboard because ChipSchool keeps no server.</p></details>
  </section>

  <section class="sec" id="levels-progress" data-chapter="Levels" aria-labelledby="pl-h">
    <div class="sec-head">{disp("Eight", "levels", tag="h2", id_="pl-h", italic_last=True)}<div class="fade"><h3 class="caps">Where you are.</h3><p class="small">Each level shows the gates you used and the challenges you finished.</p></div></div>
    <ol class="pg-levels" id="pgLevels"></ol>
  </section>

  <section class="sec sec--dark" id="daily" data-chapter="Today" data-dark aria-labelledby="dy-h">
    <div class="twocol">
      {disp("Today's", "challenge", tag="h2", id_="dy-h", italic_last=True)}
      <div class="fade pg-daily" id="pgDaily"></div>
    </div>
  </section>

  <section class="sec" id="badges" data-chapter="Badges" aria-labelledby="bd-h">
    <div class="sec-head">{disp("Badges", tag="h2", id_="bd-h")}<div class="fade"><h3 class="caps">Earned by doing.</h3><p class="small">Each one is checked against your lab history.</p></div></div>
    <ul class="pg-badges">{badges}</ul>
  </section>

  <section class="sec sec--dark" id="certificate" data-chapter="Certificate" data-dark aria-labelledby="ct-h">
    <div class="twocol">
      {disp("Certi", "ficate", tag="h2", id_="ct-h", italic_last=True)}
      <div class="fade pg-cert" id="pgCert" aria-live="polite"></div>
    </div>
  </section>

  <section class="sec" id="activity" data-chapter="Activity" aria-labelledby="ac-h">
    <div class="sec-head">{disp("Recent", "work", tag="h2", id_="ac-h", italic_last=True)}<div class="fade"><p class="small">The last things you did in the lab.</p><button type="button" class="link pg-clear" id="pgClear">Clear my progress</button></div></div>
    <ol class="pg-activity" id="pgActivity"></ol>
  </section>
</main>
'''
    return head("Your progress · ChipSchool", "Your local ChipSchool profile: levels passed, XP, badges, streak, today's challenge and your certificate.") + rail("Progress") + sheet("progress.html") + body + foot() + end('<script src="js/progress.js"></script>\n')

def page_certificate():
    body = f'''<main id="main" class="cert-page" data-cert-page data-levels="{html.escape(level_data())}">
  <section class="cert-check" data-first data-chapter="Certificate" aria-live="polite" id="certCheck"><p class="small">Checking this certificate…</p></section>
  <article class="cert" id="cert" hidden aria-labelledby="cert-name">
    <p class="cert__k">ChipSchool · Certificate of completion</p>
    <h1 class="cert__name" id="cert-name"></h1>
    <p class="cert__line">wired every circuit from NAND and LATCH gates, from NOT to a full adder and a 1-bit memory, each one graded on every input.</p>
    <ol class="cert__levels" id="certLevels"></ol>
    <dl class="cert__meta"><div><dt>Issued</dt><dd id="certDate"></dd></div><div><dt>Certificate ID</dt><dd id="certId"></dd></div><div><dt>Check it at</dt><dd>chipschool-tawny.vercel.app/certificate</dd></div></dl>
  </article>
  <div class="cert-actions" id="certActions" hidden><button type="button" class="btn btn--fill" id="certPrint">Print or save as PDF <i class="arr" aria-hidden="true"></i></button> <button type="button" class="btn" id="certCopy">Copy link</button></div>
  <p class="small cert-note" id="certNote" hidden>What this check means: the ID is a fingerprint (SHA-256) of the name, date and gate counts written in this link, so any change to them shows. ChipSchool keeps no server, so the check cannot prove who did the work; a teacher can ask for the answer links and mark them on the Teach page.</p>
</main>
'''
    return head("Certificate · ChipSchool", "Check a ChipSchool certificate of completion, and print it.") + rail("Certificate") + sheet("") + body + foot() + end('<script src="js/certificate.js"></script>\n')

def page_teach():
    rows = ""
    for i, l in enumerate(LEVELS):
        q, mins = TEACH[l["id"]]
        nrows = len(l.get("seq") or []) or 2 ** len(l["ins"])
        check = f'{nrows} rows of the truth table' if l["f"] is not None else 'seven beats of D and Q'
        rows += f'''<li class="lesson fade"><span class="lesson__n">{i+1:02d}</span><div class="lesson__main"><h3>{l["name"]}</h3><p class="lesson__idea">{l["idea"]}</p><p>{l["learn"]}</p></div>
        <dl class="lesson__dl"><dt>Warm-up</dt><dd>{q}</dd><dt>Passes when</dt><dd>all {check} match</dd><dt>Time</dt><dd><span data-count="{mins}">{mins}</span> min, suggested</dd></dl>
        <a class="link lesson__go" href="index.html#lab" data-open-level="{l["id"]}">Open level {i+1}</a></li>'''
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Teach" aria-labelledby="h">
    {disp("Teach", "a class", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">A plan for teaching with ChipSchool: eight lessons, one level each, from a single NAND to a memory bit. Students need only a browser until they tape out.</p><a class="btn btn--fill" href="#lessons">See the lessons <i class="arr" aria-hidden="true"></i></a></div>
  </section>
  <section class="sec sec--dark" id="class" data-dark data-chapter="A lesson" aria-labelledby="cl-h">
    <div class="sec-head">{disp("One", "lesson", tag="h2", id_="cl-h", italic_last=True)}<div class="fade"><h3 class="caps">Four steps, every level.</h3><p class="small">The same rhythm each time, so the class spends its time on the logic.</p></div></div>
    <ol class="four fade">
      <li><span>01</span><h3>Wire</h3><p>Students add NAND gates in the lab and choose what each one reads.</p></li>
      <li><span>02</span><h3>Pass</h3><p>The lab grades every input. A level passes when the whole truth table matches.</p></li>
      <li><span>03</span><h3>Tape out</h3><p>Optional: the circuit goes on X Layer from the student's own wallet: transistors in BEM, the tape-out fee in OKB.</p></li>
      <li><span>04</span><h3>Mark</h3><p>Students send you their circuit link. Paste the whole class below and every circuit is graded at once. Taped-out circuits can also be checked on X Layer with Verify.</p></li>
    </ol>
  </section>
  <section class="sec" id="run" data-chapter="Run a class" aria-labelledby="run-h" data-levels="{html.escape(level_data())}">
    <div class="sec-head">{disp("Run a", "class", tag="h2", id_="run-h", italic_last=True)}<div class="fade"><h3 class="caps">No accounts, no server, no cost.</h3><p class="small">Everything below runs in your browser. Links carry the work; nothing is uploaded.</p></div></div>
    <div class="run fade">
      <form class="run__card" id="asg" novalidate>
        <h3>1 · Set an assignment</h3>
        <div class="field"><label for="asgName">Class or task name</label><input id="asgName" maxlength="40" autocomplete="off" placeholder="Class 7B · logic week"></div>
        <fieldset class="run__levels"><legend>Levels</legend>{"".join(f'<label><input type="checkbox" name="lv" value="{l["id"]}"{" checked" if l["id"] in ("xor", "half") else ""}> {i+1:02d} {l["name"]}</label>' for i, l in enumerate(LEVELS))}</fieldset>
        <label class="run__check"><input type="checkbox" id="asgFew"> Ask for the fewest gates</label>
        <p class="err" id="asgErr" hidden>Choose at least one level.</p>
        <div class="btn-row"><button class="btn" type="submit">Make the link <i class="arr" aria-hidden="true"></i></button></div>
        <div class="run__out" id="asgOut" hidden><input id="asgLink" readonly aria-label="Assignment link"><button type="button" class="run__copy" id="asgCopy">Copy</button></div>
        <p class="small run__help">Students open the link: the lab shows the task and the levels to pass. When they pass, <b>Copy link</b> in the lab gives them the answer link to send you.</p>
      </form>
      <form class="run__card" id="mark" novalidate>
        <h3>2 · Mark the answers</h3>
        <div class="field"><label for="markIn">Answer links, one per line</label><textarea id="markIn" rows="7" spellcheck="false" placeholder="Asha: https://chipschool-tawny.vercel.app/?c=xor.0000…&#10;Ravi: https://…?c=half.0000…" aria-describedby="markHelp"></textarea></div>
        <p class="small" id="markHelp">Put a name and a colon before a link to see it in the table. Each circuit is run on every input in your browser, with the same rules as the lab.</p>
        <div class="btn-row"><button class="btn btn--fill" type="submit">Mark the class <i class="arr" aria-hidden="true"></i></button></div>
        <p class="visually-hidden" id="markStatus" role="status"></p>
        <div class="run__res" id="markOut" tabindex="-1"></div>
      </form>
    </div>
  </section>
{chapter_card("I", [("Eig", 0), ("ht", 1.8), ("less", 3.2), ("ons", 5)], "One idea each, from inversion to memory. Times are suggestions for a class meeting for the first time.", "card-lessons", "Lessons")}
  <section class="sec lessons-sec" id="lessons" data-chapter="Lessons" aria-labelledby="ls-h" data-progress>
    <h2 class="visually-hidden" id="ls-h">The eight lessons</h2>
    <div class="tl" aria-hidden="true"><i></i></div>
    <ol class="lessons">{rows}</ol>
  </section>
  <section class="sec sec--dark" id="needs" data-dark data-chapter="What you need" aria-labelledby="nd-h">
    <div class="twocol">
      {disp("What you", "need", tag="h2", id_="nd-h", italic_last=True)}
      <div class="prose fade">
        <h3>For the lessons</h3><p>A browser on each desk. Progress is kept in that browser, with no accounts and no sign-up.</p>
        <h3>For tape-out</h3><p>A wallet that connects to X Layer, such as OKX Wallet, with a little BEM for the transistor mint and OKB for the tape-out fee and gas. The lab reads every fee from the chain before you pay.</p>
        <h3>For marking</h3><p>The answer links your students send, pasted into “Mark the answers” above. For circuits taped out on X Layer, the processor address and circuit ID on the Verify page.</p>
        <p><a class="btn" href="verify.html" style="color:var(--bone)">Open Verify <i class="arr" aria-hidden="true"></i></a></p>
      </div>
    </div>
  </section>
</main>
'''
    return head("Teach with ChipSchool", "Eight lessons, one ChipSchool level each, plus assignment links and one-click marking for a whole class.") + rail("Teach") + sheet("teach.html") + body + foot() + end('<script src="js/teach.js"></script>\n')

def manifest():
    import json
    return json.dumps({"name": "ChipSchool: chip design on X Layer", "short_name": "ChipSchool", "description": "Learn chip design from one NAND gate, then tape it out on X Layer.",
        "start_url": "index.html", "scope": "./", "display": "standalone", "background_color": "#0b0b0b", "theme_color": "#0b0b0b",
        "icons": [{"src": "img/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
                  {"src": "img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}, indent=1) + "\n"

def service_worker():
    """Offline support. The cache name is a hash of every file it serves, so each deploy replaces the old cache."""
    import hashlib
    pages = [n for n, _ in BUILDS if n.endswith(".html")]
    assets = ["css/site.css", "favicon.svg", "manifest.webmanifest", "vendor/anime.min.js", "vendor/three.module.js", "vendor/three.core.js"]
    assets += sorted("js/" + p.name for p in (ROOT / "js").glob("*.js")) + sorted("fonts/" + p.name for p in (ROOT / "fonts").glob("*.woff2"))
    assets += sorted("img/" + p.name for p in (ROOT / "img").iterdir() if p.suffix in (".jpg", ".png") and not re.search(r"bp-(draw|real)\.jpg$|step-\w+\.jpg$", p.name) or p.name.endswith("-600.jpg"))
    h = hashlib.sha256()
    for f in pages + assets:
        fp = ROOT / f
        if fp.exists() and f != "manifest.webmanifest": h.update(f.encode() + fp.read_bytes())
    h.update(manifest().encode())
    return (ROOT / "parts" / "sw.js").read_text(encoding="utf-8").replace("__VERSION__", h.hexdigest()[:12]).replace("__PAGES__", json_list(pages)).replace("__ASSETS__", json_list(sorted(set(assets))))

def json_list(xs):
    import json
    return json.dumps(xs)

BUILDS = [("index.html", page_home), ("levels.html", page_levels), ("how-it-works.html", page_how), ("verify.html", page_verify), ("about.html", page_about), ("gates.html", page_gates), ("chips.html", page_chips), ("sandbox.html", page_sandbox), ("decode.html", page_decode), ("stack.html", page_stack), ("teach.html", page_teach), ("progress.html", page_progress), ("certificate.html", page_certificate), ("privacy.html", page_privacy), ("processor.html", page_processor), ("404.html", page_404), ("manifest.webmanifest", manifest), ("sw.js", service_worker)]


# ---- search engines: a canonical address on every page, robots.txt and a sitemap of the public pages ----
NL = chr(10)

def clean(name):
    return SITE + "/" + ("" if name == "index.html" else name[:-5])

def with_canonical(name, fn):
    def page():
        out = fn()
        noindex = '<meta name="robots" content="noindex">' + NL
        if name == "404.html":
            return out.replace("<head>" + NL, "<head>" + NL + noindex, 1)
        extra = noindex if name == "certificate.html" else ""   # processor.html carries its own
        return out.replace('<link rel="manifest"', extra + f'<link rel="canonical" href="{clean(name)}">' + NL + '<link rel="manifest"', 1)
    return page

def robots():
    return NL.join(["User-agent: *", "Allow: /", f"Sitemap: {SITE}/sitemap.xml", ""])

def sitemap():
    urls = "".join(f"  <url><loc>{clean(n)}</loc></url>" + NL for n in [p for p, _ in PAGES] + ["privacy.html"])
    return NL.join(['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', urls + "</urlset>", ""])

BUILDS = [(n, with_canonical(n, f) if n.endswith(".html") else f) for n, f in BUILDS] + [("robots.txt", robots), ("sitemap.xml", sitemap)]

# ---- vercel.json: clean URLs, cache rules and the security headers. The CSP allows only this site's own files,
# the X Layer RPC for eth_call, and the exact inline scripts the pages carry (by SHA-256), so injected script cannot run.
import base64, hashlib, json, re

def inline_hashes():
    hs = set()
    for n, f in BUILDS:
        if n.endswith(".html"):
            for body in re.findall(r"<script(?![^>]*src=)[^>]*>(.*?)</script>", f(), re.S):
                hs.add("'sha256-" + base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode() + "'")
    return sorted(hs)

def vercel():
    csp = "; ".join([
        "default-src 'self'",
        "script-src 'self' " + " ".join(inline_hashes()),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self' https://rpc.xlayer.tech",
        "worker-src 'self'",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
    ])
    sec = [
        {"key": "Content-Security-Policy", "value": csp},
        {"key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains"},
        {"key": "X-Content-Type-Options", "value": "nosniff"},
        {"key": "X-Frame-Options", "value": "DENY"},
        {"key": "Referrer-Policy", "value": "strict-origin-when-cross-origin"},
        {"key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"},
        {"key": "Cross-Origin-Opener-Policy", "value": "same-origin"},
        {"key": "Cross-Origin-Resource-Policy", "value": "same-origin"},
    ]
    long = [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]
    conf = {"cleanUrls": True, "trailingSlash": False, "headers": [
        {"source": "/(.*)", "headers": sec},
        {"source": "/fonts/(.*)", "headers": long},
        {"source": "/vendor/(.*)", "headers": long},
        {"source": "/sw.js", "headers": [{"key": "Cache-Control", "value": "no-cache"}]},
    ]}
    return json.dumps(conf, indent=2) + NL

BUILDS = BUILDS + [("vercel.json", vercel)]

if __name__ == "__main__":
    for name, fn in BUILDS:
        (ROOT / name).write_text(fn(), encoding="utf-8", newline="\n")
        print("built", name)
