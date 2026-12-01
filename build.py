#!/usr/bin/env python3
"""Builds every ChipSchool page from shared parts, so the head, rail, menu and footer stay identical."""
import re, html, pathlib
ROOT = pathlib.Path(__file__).parent

PAGES = [("index.html", "Home"), ("levels.html", "Levels"), ("how-it-works.html", "How it works"), ("verify.html", "Verify"), ("about.html", "About")]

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
<meta property="og:image" content="share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#cfcecb">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/BodoniModa.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="fonts/Montserrat.woff" as="font" type="font/woff" crossorigin>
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

def sheet(cur):
    items = "".join(f'<li><a href="{f}"{" aria-current=\"page\"" if f == cur else ""}>{n}</a></li>' for f, n in PAGES)
    return f'<nav class="sheet" id="sheet" aria-label="Pages"><ol>{items}</ol></nav>\n'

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
    dict(id="xor", name="XOR", ins=["A", "B"], outs=["Y"], f=lambda v: [v[0] ^ v[1]], best=4, learn="The classic four-gate puzzle: one gate's output feeds three others. Reuse is how real chips save area.", idea="Reuse"),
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

def toc(link_prefix="levels.html#"):
    rows = "".join(f'''<li><a href="{link_prefix}level-{l["id"]}" data-cursor="Open"><span class="n">{i+1:02d}</span><span class="t">{l["name"]}</span><span class="d">{l["learn"].split(". ")[0].rstrip(".")}.</span><span class="g">{l["best"]} gate{"s" if l["best"] > 1 else ""}</span><i class="a" aria-hidden="true"></i></a></li>''' for i, l in enumerate(LEVELS))
    return f'<ol class="toc">{rows}</ol>'

# ---------------- pages ----------------
def page_home():
    main = (ROOT / "parts" / "home_main.html").read_text()
    levels_sec = f'''
  <section class="sec" id="curriculum" data-chapter="Levels" aria-labelledby="levels-h">
    <div class="sec-head">
      {disp("Eight", "levels", tag="h2", id_="levels-h", italic_last=True)}
      <div class="fade"><h3 class="caps">From one gate to an adder.</h3><p class="small">Each level adds one idea and has one hint. The number on the right is the fewest gates that pass it.</p></div>
    </div>
    {toc()}
  </section>
'''
    built_sec = f'''
  <section class="sec sec--dark" id="built" data-chapter="TapeOut" data-dark aria-labelledby="built-h">
    <div class="sec-head">
      {disp("Built", "on Tape", "Out", tag="h2", id_="built-h")}
      <div class="fade"><h3 class="caps">The same parts as every TapeOut chip.</h3><p class="small">Your circuit is not a picture of a chip. It is the netlist format, processor and calls that TapeOut uses on X Layer. <a class="link" href="how-it-works.html" style="color:var(--bone)">See how it works</a></p></div>
    </div>
    <div class="facts fade">
      <div><b><span data-count="2">2</span></b><p>Transistor types build every circuit: NAND computes, LATCH remembers.</p></div>
      <div><b><span data-count="7">7</span> bytes</b><p>One NAND gate in TAP-02: an opcode and the two signals it reads.</p></div>
      <div><b><span data-count="1">1</span> tx</b><p>Tapes out a whole circuit and gives it an ID on X Layer.</p></div>
      <div><b>eval()</b><p>The free read call that grades a circuit on every input.</p></div>
    </div>
  </section>
'''
    c_lab = chapter_card("III", [("The", 0), ("La", 2.2), ("b", 4.6)], "Eight levels, each graded on every input in your browser before X Layer ever sees them.", "card-lab", "The lab")
    c_in = chapter_card("II", [("In", 0), ("si", 1.6), ("de", 3.4)], "Lift the lid of a chip and keep going down: the die, the gates, and four of them that make the XOR you will build.", "card-in", "Inside")
    main = main.replace('  <section class="lab-sec"', c_in + INSIDE + levels_sec + built_sec + c_lab + '  <section class="lab-sec"', 1)
    main = main.replace('<section class="hero" id="top"', '<section class="hero" id="top" data-first', 1)
    main = main.replace('    </h1>\n    <div class="hero__foot', '    </h1>\n    <svg class="hero__slash" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="34" y1="96" x2="66" y2="4" pathLength="100"/></svg>\n    <div class="hero__foot', 1)
    main = main.replace('aria-labelledby="hero-h">', 'aria-labelledby="hero-h">\n    ' + traces_svg() + '\n    <p class="chain"><i aria-hidden="true"></i>X Layer · chain 196</p>', 1)
    main = main.replace('  <section class="story"', marquee(["NAND", "LATCH", "TAP-02", "<em>eval()</em>", "<em>step()</em>", "X Layer", "TapeOut"]) + '  <section class="story"', 1)
    main = main.replace('<section class="story" id="story"', '<section class="story" id="story" data-cursor="Scroll"', 1)
    main = main.replace('class="frame frame--chip clip" data-chip3d', 'class="frame frame--chip clip" data-chip3d data-cursor="Move"', 1)
    main = main.replace('  <section class="close"', marquee(["Wire", "Pass", "Tape out", "Prove"], dark=True, direction="right") + chapter_card("IV", [("Tape", 0), ("O", 3.2), ("ut", 4.4)], "One transaction puts your circuit on X Layer, where it gets an ID and anyone can run it.", "card-tape", "Tape out") + '  <section class="close"', 1)
    main = main.replace('  <section class="story"', chapter_card("I", [("The", 0), ("Ch", 1.8), ("ip", 3.9)], "Every chip on TapeOut is built from two parts: NAND to compute, LATCH to remember.", "card-chip", "The chip") + '  <section class="story"', 1)
    main = main.replace('<a class="link" href="mailto:hello@chipschool.example">Email us</a>', '<a class="link" href="levels.html">Levels</a><a class="link" href="how-it-works.html">How it works</a><a class="link" href="verify.html">Verify</a><a class="link" href="about.html">About</a><a class="link" href="privacy.html">Privacy</a>')
    loader = (ROOT / "parts" / "loader.html").read_text()
    chip = '''<script type="module">
/* the live chip loads once its frame is near, and not on a data-saving connection */
const st=document.querySelector('[data-chip3d]');
if(st&&!(navigator.connection&&navigator.connection.saveData)){const go=()=>import('./js/chip3d.js');
  const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){io.disconnect();('requestIdleCallback' in window)?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}},{rootMargin:'0px 100% 0px 0px'});io.observe(st)}
const dt=document.querySelector('[data-die3d]');
if(dt&&!(navigator.connection&&navigator.connection.saveData)){const io2=new IntersectionObserver(([e])=>{if(e.isIntersecting){io2.disconnect();import('./js/die3d.js')}},{rootMargin:'120% 0px'});io2.observe(dt)}
</script>
'''
    return (head("ChipSchool: chip design lessons on X Layer", "Eight browser levels from NOT to a full adder, wired from NAND gates. Tape each circuit out on X Layer, where eval() grades it.")
            + loader + rail("ChipSchool") + sheet("index.html") + main + "\n" + end('<script src="js/lab.js"></script>\n' + chip))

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
    <div class="sec-head">{disp("Tape", "out", tag="h2", id_="to-h")}<div class="fade"><h3 class="caps">Three calls, one wallet.</h3><p class="small">The fees are read from the processor at the moment you tape out and paid in OKB.</p></div></div>
    <ol class="steps fade">
      <li><h3 class="caps">Mint the transistors</h3><p class="small">One NAND or LATCH token for each gate you used, at the processor's mint price.</p></li>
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
        <tr><th>ChipSchool processor</th><td>To come<small>Created on X Layer before launch; its address will be listed here.</small></td></tr>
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

def page_verify():
    opts = "".join(f'<option value="{l["id"]}"{" selected" if l["id"] == "xor" else ""}>{i+1:02d} · {l["name"]}</option>' for i, l in enumerate(LEVELS) if l["f"] is not None)
    body = f'''<main id="main">
  <section class="page-hero" data-first data-chapter="Verify" aria-labelledby="h">
    {disp("Ver", "ify", id_="h", italic_last=True)}
    <div class="fade"><p class="lede drop">Check any circuit on X Layer against a ChipSchool level. The page asks the chain for its output on every input and compares it with the truth table.</p></div>
  </section>
  <section class="sec sec--dark" id="check" data-chapter="Check" data-dark aria-labelledby="ck-h">
    <div class="twocol">
      <div>{disp("Check", "a circuit", tag="h2", id_="ck-h", italic_last=True)}<p class="small fade" style="margin-top:28px">Memory levels use step() over several beats; this check covers the seven levels without state.</p></div>
      <div>
        <form class="form" id="vform" novalidate>
          <div class="field"><label for="cpu">Processor address</label><input id="cpu" name="cpu" autocomplete="off" spellcheck="false" inputmode="text" placeholder="0x…" aria-describedby="cpu-err"><p class="err" id="cpu-err" hidden>Write the address as 0x followed by 40 hex characters.</p></div>
          <div class="field"><label for="cid">Circuit ID</label><input id="cid" name="cid" inputmode="numeric" autocomplete="off" aria-describedby="cid-err"><p class="err" id="cid-err" hidden>Write the circuit ID as a whole number, like 3.</p></div>
          <div class="field"><label for="lvl">Level to check against</label><select id="lvl" name="lvl">{opts}</select></div>
          <div class="btn-row"><button class="btn" type="submit" style="color:var(--bone)">Check on X Layer <i class="arr" aria-hidden="true"></i></button></div>
        </form>
        <div class="result" id="result" aria-live="polite"></div>
      </div>
    </div>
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
  <section class="sec sec--dark" id="road" data-chapter="Roadmap" data-dark aria-labelledby="rd-h">
    <div class="sec-head">{disp("Road", "map", tag="h2", id_="rd-h")}<div class="fade"><h3 class="caps">Built for X Layer TapeOut Accelerate.</h3><p class="small">ChipSchool is an entry in the OKX Build X series, December 2026.</p></div></div>
    <ol class="road fade" style="color:var(--bone)">
      <li><b class="now">Now</b><p>Eight levels in the browser lab, graded on every input, with each circuit written as TAP-02 bytes.</p></li>
      <li><b>Next</b><p>The ChipSchool processor on X Layer mainnet, tape-out from the lab with your wallet, and onchain checks for every level.</p></li>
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
      <h3>Your lab progress</h3><p>The circuits you build and the levels you pass are saved in your own browser (localStorage). They never leave your device unless you tape a circuit out.</p>
      <h3>Checks on X Layer</h3><p>The Verify page sends the processor address and circuit ID you type to a public X Layer node, to ask for the circuit's outputs. Nothing else is sent.</p>
      <h3>Tape-out</h3><p>A tape-out is a transaction from your own wallet. Like every transaction on X Layer, it is public.</p>
    </div>
  </section>
</main>
'''
    return head("Privacy: ChipSchool", "What ChipSchool keeps: your lab progress, in your own browser.") + rail("Privacy") + sheet("") + body + foot() + end()

def page_404():
    body = f'''<main id="main">
  <section class="lost" data-first data-chapter="Not found" aria-labelledby="h">
    {disp("404", id_="h")}
    <p class="lede fade" style="margin:0 auto">This page is not on the chip.</p>
    <p class="fade"><a class="btn btn--fill" href="index.html">Back to ChipSchool <i class="arr" aria-hidden="true"></i></a></p>
  </section>
</main>
'''
    return head("Not found: ChipSchool", "This page does not exist.") + rail("Not found") + sheet("") + body + end()

for name, fn in [("index.html", page_home), ("levels.html", page_levels), ("how-it-works.html", page_how), ("verify.html", page_verify), ("about.html", page_about), ("privacy.html", page_privacy), ("404.html", page_404)]:
    (ROOT / name).write_text(fn())
    print("built", name)
