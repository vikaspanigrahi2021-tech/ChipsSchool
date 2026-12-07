# ChipSchool

[![ChipSchool: chip design in your browser, taped out on X Layer](share.jpg)](https://chipschool-tawny.vercel.app)

Chip design lessons on X Layer. Students wire logic from NAND and LATCH gates in the browser, pass eight levels from NOT to a 1-bit memory, and tape their circuits out on X Layer with TapeOut, where `eval()` grades them on every input.

Built for **X Layer TapeOut Accelerate** (OKX Build X series), December 2026.

| | |
| --- | --- |
| **Live site** | https://chipschool-tawny.vercel.app |
| **ChipSchool processor** (X Layer, chain 196) | `0x97b60bb5dd99ef0463293404d495bc00ffa5ac82` |
| **On-chain proof** | [Circuit 2, a NOT taped out from the lab, checked by `eval()` on every input](https://chipschool-tawny.vercel.app/verify?cpu=0x97b60bb5dd99ef0463293404d495bc00ffa5ac82&id=2&lvl=not) |
| **Try it in 10 seconds** | Open the home page, tap A and B on the NAND gate, then scroll to the lab |

## Why it matters

Chip design is usually taught with expensive tools, thick textbooks and closed labs, so most people never try it. ChipSchool starts from one idea, the NAND gate, and takes a learner all the way to a real circuit stored on chain. It needs no install, no account and no server. Learning is free, and a tape-out costs cents.

- **Innovation.** The only way to learn logic design where your homework becomes a real on-chain circuit, and the grade comes from the chain itself (`eval()`), so a pass cannot be faked.
- **Ecosystem.** Built on TapeOut's factory, transistor and processor contracts, using the TAP-02 netlist format. It is a fully static site that can be hosted on X Layer DeWEB.
- **Ready to use.** Eight levels, a sandbox, a decoder, a teacher mode and certificates. Works on phone and desktop, works offline, and has a live seven-step tape-out tracker.

## What it does

- **The lab.** Eight levels: NOT, AND, OR, XOR, half adder, multiplexer, full adder, 1-bit memory. Each one is graded on every input in the browser, with a drag-and-drop schematic canvas, a truth table, the circuit's TAP-02 bytes (the netlist format TapeOut processors store) and a plain reason when a row is wrong. Hints come in three steps: the idea, a start, then the answer. Each level has a short objective, why it matters, and two extra challenges.
- **A 60-second primer** for anyone who has never seen a logic gate, and a guided tour of the lab.
- **Free onchain grading.** The Verify page runs `eval()` on X Layer for every input, or `step()` over seven beats for the memory level, and compares the answers with the level. No wallet and no fee.
- **Live on X Layer today.** A read-only scan of all 4,025 circuits on the TapeOut factory's processors found 205 that already pass a ChipSchool logic level. One per level, plus a real single-LATCH memory, is on the Verify page, one click to grade. The lab links each passed level to its onchain twin.
- **The ChipSchool processor is live** on X Layer mainnet: `0x97b60bb5dd99ef0463293404d495bc00ffa5ac82` (created 7 Dec 2026). Its first circuit, a NOT taped out from the lab, is circuit 2, and eval() confirms it on every input: [verify it](https://chipschool-tawny.vercel.app/verify?cpu=0x97b60bb5dd99ef0463293404d495bc00ffa5ac82&id=2&lvl=not).
- **Tape-out from the lab.** The student's own wallet mints only the missing NAND/LATCH transistors and calls `tapeout()`. Every fee is read from the chain first, and each transaction runs as a free `eth_call` before the wallet asks for gas. It works with any processor the factory made, and with both transistor-contract versions (fees in the BEM token or in OKB).
- **For teachers.** On the Teach page a teacher sets an assignment as a link. Students send back their circuit links, and the whole class is marked at once in the browser: pass, rows wrong, gates used, fewest or not, with a CSV copy. No accounts, no server.
- **For students.** Circuits are shared by link. The Progress page keeps XP, badges, a daily streak and a daily level, all in the browser. Passing all eight levels issues a certificate with the gates used per level and an ID (SHA-256) that anyone can re-check on the certificate page.
- **Sandbox.** Seven gates (AND, OR, NOT, NAND, NOR, XOR, XNOR) with no levels: wire anything, watch it run, then compile it to the NAND-only TAP-02 netlist a processor stores, checked again on every input.
- **Works offline, installs like an app.** A service worker keeps the whole course available without a network once it has loaded, and the site can be added to a phone's home screen. No account, no server, nothing sent anywhere.
- **Costs.** Learning is free. A tape-out costs about 0.01 BEM (transistor mint) and 0.0013 OKB (tape-out fee), with gas well under 0.0001 OKB a call (read from the chain, 4 Dec 2026).

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Home: the story with a 3D chip, inside a chip, a drawing-to-board scroll scan, the eight levels, the live lab, FAQ |
| `progress.html` | XP, badges, streak, daily level, the certificate |
| `certificate.html` | A printable certificate that re-checks its own ID |
| `sandbox.html` | Free-form logic with seven gates, compiled to TAP-02 |
| `chips.html` | Six real IC packages in 3D at true size, with a terminal spec panel |
| `levels.html` | Every level with its inputs, outputs and truth table |
| `gates.html` | A 3D bench for NAND (transistors visible) and LATCH |
| `stack.html` | The four layers a circuit passes through, in 3D |
| `how-it-works.html` | TAP-02 format, tape-out steps, TapeOut contracts on X Layer |
| `decode.html` | TAP-02 hex to bytes, gates, schematic and truth table |
| `verify.html` | Check any circuit on X Layer against a level; live examples |
| `teach.html` | Eight lesson plans, assignment links and class marking |
| `about.html`, `privacy.html`, `404.html` | About, privacy and not-found pages |
| `processor.html` | Owner tool (not in the menu): create the ChipSchool processor through the factory |

## TapeOut on X Layer (chain 196)

| Call | Where |
| --- | --- |
| `createCPU(name, symbol, story, supplyCap, mintPrice)` | Factory `0x1f09DAeFA827f02CBb40967cc91b259763760761`; deploy fee in BEM |
| `mint(id, amount)`: NAND id 0, LATCH id 1 | The processor's `transistors()` contract (ERC-1155); fee in BEM, or OKB on early versions |
| `tapeout(bytes, nIn, nOut)` with `TAPEOUT_FEE()` in OKB | The processor; burns one transistor per gate and mints the circuit as an ERC-721 |
| `eval(id, inputs)`, `step(id, inputs, state)` | The processor; free read calls |

## Run it

A static site with no outside requests: fonts (WOFF2), three.js and anime.js ship in the repo, so it can also live on X Layer DeWEB.

```bash
python3 -m http.server 8000      # then open http://localhost:8000
python3 build.py                 # every page is generated from build.py and parts/
python3 -m unittest discover tests
```

`tools/check_pages.sh` opens every page in headless Chrome and fails on any script error. The tests use the Python standard library only. They pin the lab's simulator to circuits graded on chain, keep the level data in `build.py`, `js/lab.js` and `js/verify.js` in agreement, check that pages are not stale, and check that nothing loads from another server.

## Credits

Bodoni Moda, Montserrat and JetBrains Mono (SIL OFL, see `fonts/`). three.js and anime.js (MIT). The TAP-02 byte layout follows TapeOut's specification, with the open-source TapeSynth project (MIT) as reference.
