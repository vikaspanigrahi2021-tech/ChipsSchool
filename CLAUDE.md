# ChipSchool: context for Claude Code

This file carries the full context of the earlier Claude chat session that built this repo, so work can
continue in Claude Code without re-explaining. Read it first.

## Working with the owner

- The owner (GitHub `vikaspanigrahi2021-tech`) writes in **Hinglish**; reply in Hinglish, short and clear.
- **Do every step yourself** that you can (build, test, commit, push, deploy). Don't hand steps back.
- Ask only when a choice is genuinely theirs or something can't be undone.
- **Never** send transactions, spend OKB, or sign anything with a wallet. Prepare it; the owner signs.
- Every commit ends with the attribution lines for the session you are in.

## The project

**ChipSchool**: chip design lessons on X Layer. Students wire circuits from NAND and LATCH gates in the
browser lab, pass 8 levels (NOT, AND, OR, XOR, Half adder, Multiplexer, Full adder, 1-bit memory), and
tape circuits out on X Layer with **TapeOut**, where `eval()` grades them on every input.

- Hackathon: OKX **Build X series, X Layer TapeOut Accelerate** season (https://web3.okx.com/xlayer/build-x-series).
- **Deadline: 7 Dec 2026, 23:59 UTC** (8 Dec, 5:29 AM IST). Submission: Google Form https://forms.gle/EoDNbxQ65dev1wFd9
- Judging: user value and commercial potential, innovation, ecosystem integration (DeWEB, FabX, TapeCode,
  TapeKit, TapeSend), product readiness and UX, and a demo video of 3 minutes or less.
- Live: **https://chipschool-tawny.vercel.app** (Vercel project `chipschool`, team `team_AuR118YJZS3M6mMWhoNJA02N`).
  Pushing to `main` on GitHub auto-deploys.
- A copy of the site also sits on the owner's Windows PC: `C:\Users\vikas Panigrahi\Documents\ChipSchool\site-editorial`
  (synced by hand, not a git clone). Blender renders are in `Documents\ChipSchool`.

## How the site is built

Static multi-page site, **no framework, no outside requests** (fonts, three.js, anime.js are vendored),
so it can also be hosted on chain with DeWEB.

- **`build.py` generates every `.html` page**. Do not edit the HTML by hand; edit `build.py` (or
  `parts/home_main.html`, `parts/loader.html`) and run `python3 build.py`.
- `build.py` holds the shared parts (`head`, `rail`, `sheet` menu, `foot`), the `LEVELS` data, helpers
  (`disp` staggered display headings, `chapter_card`, `marquee`, `truth`, `mini_sch`), and one
  `page_*()` function per page. `PAGES` drives the menu and footer.
- Pages: index (home), levels, progress, gates, sandbox, chips, stack, how-it-works, decode, verify, teach, about, privacy, 404.
- `css/site.css`: the whole design. Font URLs are `../fonts/...`.
- `vercel.json`: cleanUrls plus cache headers for fonts and vendor.

### Design

Editorial look modelled on venus-story.com:
- Colours: paper `#cfcecb`, ink `#0b0b0b`, bone `#f0efed`, red `#e3241b`. The blueprint section uses `#1c4694`.
- Type: Bodoni Moda (display, italic for accents), Montserrat, JetBrains Mono. Self-hosted WOFF2 subsets
  (converted from WOFF with fontTools, Dec 2026).
- Phones: `vendor/three.*.js` is the r188dev build minified with rjsmin (licence header kept; shaders are
  `\n` strings, so minifying is safe). 3D canvases cap the pixel ratio at 1.5 under 760 px wide; home 3D
  modules import only after `load` and an idle callback; the tape-out cost RPC runs only when the lab is near.
- A left vertical rail shows the current chapter in a red block. `data-chapter` on sections feeds it,
  and `data-dark` turns the rail dark.

### Scripts

| File | What it does |
| --- | --- |
| `js/fx.js` | Motion layer: letter-split reveals, `data-count` counters, smooth wheel scroll (hands over to keys and anchors), scroll-speed marquees, custom cursor with `data-cursor` labels, magnetic buttons, page curtains |
| `js/site.js` | Reveals (IntersectionObserver; watches the parent of clipped elements), loader once per session, horizontal story, rail label, menu sheet, `[data-open-level]` links |
| `js/scenes.js` | Chapter cards (scattered letters assemble and a slash draws, Venus style), captions for pinned 3D sections (`[data-inside]`, `li[data-from]`), photo drift, `[data-progress]` |
| `js/lab.js` | The lab: levels, gate editor, simulator, grader, schematic, TAP-02 encode |
| `js/chip3d.js` | Home: 3D chip in the story (Dec 2026 redesign): a laser-marked "ChipSchool CS7400N · QUAD 2-INPUT NAND" part with a pin-1 dimple, silkscreen footprint, soft spot key light, pale-gold light packets along the copper; transparent canvas with a CSS radial mask so it melts into the section. `img/chip-poster.jpg` was rendered from it with headless Chrome. |
| `js/die3d.js` | Home: "Inside a chip" scroll 3D (lid lifts, die, gate wave, XOR rises) |
| `js/sand3d.js` | Home: **particle scatter**. A NAND gate made of 64k sand grains, with per-grain CPU physics. Grains the cursor passes are caught and follow lagged points on its path, so they form ribbons, then spring home. A ghost hand demos it. |
| `js/blueprint.js` | Home: **blueprint reveal**, CAD-sheet style (Dec 2026 redesign): GPU ping-pong float mask; speed-sized capsule stamps start above the cut and count down, so a stroke holds then closes cleanly. One crisp 1.5 px cut line, a thin shadow under the edge, the board fully opaque (owner asked for no see-through inside) with a slight parallax, dashed CAD guides and an X/Y mm readout. Section is 16:9 on wide screens. Images `img/bp-draw*.jpg` and `img/bp-real*.jpg` (Dec 2026 redesign, to match the story chip) are rendered from one scene, `tools/bp_scene.html` (`?mode=draw` hidden-line drawing with callouts and a title block, `?mode=real` dark board with the CS7400N), by `tools/render_bp.sh` (serve the repo on 127.0.0.1:8765; headless Chrome + Pillow). The owner wants the inside **dark and detailed**. `tools/enrich_board.py` was for the old render. |
| `js/chips.js` + `js/chips3d.js` | Chips page (Dec 2026): a studio turntable of six IC packages built in code at true size (DIP-14 74HC00, SOIC-14, TQFP-44 "ChipSchool CS-01", QFN-32, BGA-64, and an open package with die and gold bond wires). PMREM soft-box environment, a PCF contact shadow on a fading millimetre-grid inspection bench, transparent canvas (owner called the old mirror/dust/glow look "AI slop"). The spec panel is a terminal (`chip_term()` in build.py: `$ chipschool inspect <id>`, fields, the real 74HC00 pinout for DIP/SOIC); tabs are in `CHIPS`; models prebuild while idle. |
| `js/sandbox.js` | Sandbox page (Dec 2026): AND/OR/NOT/NAND/NOR/XOR/XNOR on a drag-and-drop canvas, live switches and lamps, truth table, undo/redo, share link (?s=), and a compile to the NAND-only TAP-02 netlist (outputs last) that is re-checked on every input; links to the Decoder. `window.ChipSandbox` exposes state/compile/evaluate for testing. |
| `js/progress.js` + `js/certificate.js` | Local profile from the lab's own record (`save.done`, `save.ch`, `save.log`): XP (100/pass, +50 fewest, +25/challenge), badges, streak, daily level, certificate with a SHA-256 ID re-checked on certificate.html. No leaderboard (no server). The first-visit XOR is a worked example (`save.demoXor`) and does not count. |
| `js/primer.js` | The 60-second "New to logic?" dialog before level 1. |
| `js/gates.js` + `js/gates3d.js` | Gates page: a 3D bench for NAND (transistors visible) and LATCH (beats). Controls emit `gate:state` |
| `js/decode.js` + `js/bytes3d.js` | Decoder: TAP-02 hex to bytes, gates, schematic and truth table. Preset answers per level. Byte helix in 3D |
| `js/stack3d.js` | Stack page: four layers taken apart by scroll; tape-out beam down, eval() beam up |
| `js/verify.js` | Verify: `eth_call eval` for every input via window.ethereum or the RPC, compared with the truth table |

3D modules load lazily from small inline loaders in `build.py`, keyed to `data-*` attributes.
Everything honours `prefers-reduced-motion`, and pointer effects are off on touch.

### Testing

- `python -m unittest discover tests` (stdlib only): build.py and lab.js levels agree, real chain netlists
  pass every level at its `best` gate count, pages are not stale, nothing loads from another server.
  Importing build.py no longer writes pages; only `python build.py` does.
- Verify page "Live on X Layer": `EXAMPLES`/`SCAN` in build.py. A read-only scan (2 Dec 2026) of all 4,025
  circuits on the factory's processors found 205 that pass a ChipSchool level; one per level, confirmed
  with eval(). They belong to other TapeOut projects. This is the zero-cost onchain demo.
- The owner has no budget for fees: don't plan work that needs BEM or OKB unless they say so.
- On the owner's Windows PC: Git and Python 3.12 are installed (winget); run
  `%LOCALAPPDATA%\Programs\Python\Python312\python.exe build.py`. build.py writes UTF-8 with LF.
- Serve with `python3 -m http.server`, then drive Chrome with Playwright (`/usr/bin/google-chrome`,
  `--use-gl=swiftshader --enable-webgl --ignore-gpu-blocklist`).
- Screenshot at 1440x900 and 390x844 (mobile), check `document.documentElement.scrollWidth === 390`
  (no sideways overflow), and check there are no page errors.
- Headless WebGL runs at about 12 fps, so judge motion with sub-stepped physics or offline sims.

## TapeOut on X Layer (facts used by the site)

- Chain 196, RPC `https://rpc.xlayer.tech`.
- **TAP-02 netlist**:
  - NAND is 7 bytes: `00` + a(3 bytes) + b(3 bytes). LATCH is 4 bytes: `01` + d(3 bytes).
  - Signals: 0 = const0, 1 = const1, then the inputs, then one per gate in order. The last nOut gates are the outputs.
- **Processor calls**:
  - `eval(uint256,bytes)` 0x934d06ea
  - `tapeout(bytes,uint32,uint32)` 0x7bd3ac1d
  - `step(uint256,bytes,bytes)`
  - `TAPEOUT_FEE()` 0xadfb2b69
  - `transistors()` 0x6fbd1719
  - `mintPrice()` 0x6817c76c
  - `protocolFee()` 0xb0e21e8a
  - `mint(uint256,uint256)` 0x1b2ef1ca, value = n × mintPrice + protocolFee
  - `balanceOf(address,uint256)` 0x00fdd58e
- **Contracts**:
  - Factory 0x1f09DAeFA827f02CBb40967cc91b259763760761
  - Container opener 0x536adD8F30f03b69f6fbF29d425A816A0dC50106
  - DeWEB SiteRegistry 0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6
  - DomainBinding 0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9
  - TapeSend hub 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee
- No reliable public description of FabX, TapeCode or TapeKit was found. Don't invent claims about them.

### Read from chain (2 Dec 2026)

- The factory is an ERC-1967 proxy; implementation `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`.
- Factory: `createCPU(string name, string symbol, string story, uint256 supplyCap, uint256 mintPrice)`
  0x47f9b5fd, **not payable** (confirmed by eth_call: a huge 5th arg reverts "price too high").
  `deployFee()` 0xeb2a5d2c = 1e7 units of **BEM** (0.1 BEM), pulled with transferFrom, so approve BEM to the
  factory first. `cpuCount()` 0xa94da8a7 (474 then), `cpuAt(uint256)` 0x4bc7cbbd, `isCPU(address)`.
- **BEM** = ERC-20 `0x60e62efa9405d6873c5deabd4e6cc91c25363952`, 8 decimals (read from `BEM()` 0x65bcc02b).
  This is what CLAUDE.md earlier called "OKB" for mint/deploy fees; only `tapeout()` takes OKB.
- CPU (beacon proxy): `TAPEOUT_FEE()` = 0.0013 OKB, sent as msg.value ("tapeout fee" revert otherwise);
  `tapeout()` burns one transistor per gate from the caller (no approval needed), mints an ERC-721 to
  the caller; the circuit ID is that Transfer event's tokenId.
- Transistors (ERC-1155, separate contract from `transistors()`): NAND id 0, LATCH id 1;
  `mint(uint256 id, uint256 amount)`, **not payable**, pulls `protocolFee()` (0.01 BEM) + amount ×
  `mintPrice()` in BEM, so approve BEM to the transistors contract first.
- `rpc.xlayer.tech` caps `eth_getLogs` at 100 blocks.

## What is left (in priority order before the deadline)

1. **ChipSchool processor on X Layer.** `processor.html` (not in the menu, `js/processor.js`) does it: the
   owner opens it in a wallet browser, needs 0.1 BEM plus gas, and signs approve + createCPU. Then set
   `CPU_ADDR` in `build.py` and rebuild: that fills the lab, how-it-works and verify.
2. ~~Wallet tape-out from the lab~~ **done** (`js/tapeout.js`): approve BEM, mint missing NAND/LATCH,
   `tapeout()` with the live fee, then links to verify.html?cpu=&id=&lvl= (auto-checks). Tested with a mock
   wallet and eth_call against a live CPU; it stays disabled until `CPU_ADDR` is set.
   Students need BEM for the mint: find out where BEM is obtained and say so on the site.
   Teach page (Dec 2026): assignment links (`index.html?as=<ids>&cls=<name>&few=1`, shown as a banner in the
   lab, kept in `save.asg`) and class marking in `js/teach.js` (paste answer links `?c=<level>.<hex>`, graded
   offline with the lab's rules; level data from `build.level_data()`, memory beats from `build.MEM_SEQ`).
3. **DeWEB hosting** of the static site; TapeSend message on a pass (planned).
4. **Demo video** of 3 minutes or less (ffmpeg is available in the cloud workspace) and the **submission form text**.

## History of requests (for tone and taste)

- Restyled after venus-story.com (UI, animation, colours).
- Asked for more pages, more 3D, "professional, top detailing".
- Asked to copy effects 1 and 2 from a reel ("10 website effects AI won't add unless you ASK"):
  particle scatter and blueprint reveal, made smooth and matching the video exactly.
  The other 8 (gravity page, exploded view, jelly scroll, page road, flavor spin, photo tunnel,
  spiral gallery, letter portal) were offered and **not** requested.
