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
- Pages: index (home), levels, gates, stack, how-it-works, decode, verify, teach, about, privacy, 404.
- `css/site.css`: the whole design. Font URLs are `../fonts/...`.
- `vercel.json`: cleanUrls plus cache headers for fonts and vendor.

### Design

Editorial look modelled on venus-story.com:
- Colours: paper `#cfcecb`, ink `#0b0b0b`, bone `#f0efed`, red `#e3241b`. The blueprint section uses `#1c4694`.
- Type: Bodoni Moda (display, italic for accents), Montserrat, JetBrains Mono. Self-hosted WOFF subsets.
- A left vertical rail shows the current chapter in a red block. `data-chapter` on sections feeds it,
  and `data-dark` turns the rail dark.

### Scripts

| File | What it does |
| --- | --- |
| `js/fx.js` | Motion layer: letter-split reveals, `data-count` counters, smooth wheel scroll (hands over to keys and anchors), scroll-speed marquees, custom cursor with `data-cursor` labels, magnetic buttons, page curtains |
| `js/site.js` | Reveals (IntersectionObserver; watches the parent of clipped elements), loader once per session, horizontal story, rail label, menu sheet, `[data-open-level]` links |
| `js/scenes.js` | Chapter cards (scattered letters assemble and a slash draws, Venus style), captions for pinned 3D sections (`[data-inside]`, `li[data-from]`), photo drift, `[data-progress]` |
| `js/lab.js` | The lab: levels, gate editor, simulator, grader, schematic, TAP-02 encode |
| `js/chip3d.js` | Home: 3D chip in the story |
| `js/die3d.js` | Home: "Inside a chip" scroll 3D (lid lifts, die, gate wave, XOR rises) |
| `js/sand3d.js` | Home: **particle scatter**. A NAND gate made of 64k sand grains, with per-grain CPU physics. Grains the cursor passes are caught and follow lagged points on its path, so they form ribbons, then spring home. A ghost hand demos it. |
| `js/blueprint.js` | Home: **blueprint reveal**. A GPU ping-pong float mask with capsule stamps, a crisp noisy head, a see-through tail and a light rim. Images are `img/bp-real*.jpg` and `img/bp-draw*.jpg`, rendered from one three.js scene so they line up. |
| `js/gates.js` + `js/gates3d.js` | Gates page: a 3D bench for NAND (transistors visible) and LATCH (beats). Controls emit `gate:state` |
| `js/decode.js` + `js/bytes3d.js` | Decoder: TAP-02 hex to bytes, gates, schematic and truth table. Preset answers per level. Byte helix in 3D |
| `js/stack3d.js` | Stack page: four layers taken apart by scroll; tape-out beam down, eval() beam up |
| `js/verify.js` | Verify: `eth_call eval` for every input via window.ethereum or the RPC, compared with the truth table |

3D modules load lazily from small inline loaders in `build.py`, keyed to `data-*` attributes.
Everything honours `prefers-reduced-motion`, and pointer effects are off on touch.

### Testing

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

## What is left (in priority order before the deadline)

1. **ChipSchool processor on X Layer.** Create it via the factory; the owner signs with their wallet
   and OKB. Then put its address on how-it-works (the "To come" row) and in verify.
2. **Wallet tape-out from the lab**: mint transistors, then call `tapeout()`, reading the fees live.
3. **DeWEB hosting** of the static site; TapeSend message on a pass (planned).
4. **Demo video** of 3 minutes or less (ffmpeg is available in the cloud workspace) and the **submission form text**.

## History of requests (for tone and taste)

- Restyled after venus-story.com (UI, animation, colours).
- Asked for more pages, more 3D, "professional, top detailing".
- Asked to copy effects 1 and 2 from a reel ("10 website effects AI won't add unless you ASK"):
  particle scatter and blueprint reveal, made smooth and matching the video exactly.
  The other 8 (gravity page, exploded view, jelly scroll, page road, flavor spin, photo tunnel,
  spiral gallery, letter portal) were offered and **not** requested.
