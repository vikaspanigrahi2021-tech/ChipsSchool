# ChipSchool

Chip design lessons on X Layer. Students wire logic from NAND and LATCH gates in the browser, pass eight levels from NOT to a 1-bit memory, and tape their circuits out on X Layer with TapeOut, where `eval()` grades them on every input.

Built for **X Layer TapeOut Accelerate** (OKX Build X series), December 2026.
Live: **https://chipschool-tawny.vercel.app**

## What it does

- **The lab.** Eight levels: NOT, AND, OR, XOR, half adder, multiplexer, full adder, 1-bit memory. Each one is graded on every input in the browser, with a live schematic, a truth table and the circuit's TAP-02 bytes, the netlist format TapeOut processors store.
- **Free onchain grading.** The Verify page runs `eval()` on X Layer for every input, or `step()` over seven beats for the memory level, and compares the answers with the level. No wallet and no fee.
- **Live on X Layer today.** A read-only scan of all 4,025 circuits on the TapeOut factory's processors found 205 that already pass a ChipSchool logic level. One per level, plus a real single-LATCH memory, is on the Verify page, one click to grade. The lab links each passed level to its onchain twin.
- **Tape-out from the lab.** The student's own wallet mints only the missing NAND/LATCH transistors and calls `tapeout()`. Every fee is read from the chain first, and each transaction runs as a free `eth_call` before the wallet asks for gas. It works with any processor the factory made, and with both transistor-contract versions (fees in the BEM token or in OKB).
- **For teachers.** On the Teach page a teacher sets an assignment as a link. Students send back their circuit links, and the whole class is marked at once in the browser: pass, rows wrong, gates used, fewest or not, with a CSV copy. No accounts, no server.
- **For students.** Circuits are shared by link. Progress stays in the browser, and passing all eight levels gives a PNG certificate.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Home: the story, 3D chip and die, blueprint reveal, the eight levels, the live lab |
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

The tests use the Python standard library only. They pin the lab's simulator to circuits graded on chain, keep the level data in `build.py`, `js/lab.js` and `js/verify.js` in agreement, check that pages are not stale, and check that nothing loads from another server.

## Credits

Bodoni Moda, Montserrat and JetBrains Mono (SIL OFL, see `fonts/`). three.js and anime.js (MIT). The TAP-02 byte layout follows TapeOut's specification, with the open-source TapeSynth project (MIT) as reference.
