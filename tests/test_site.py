"""ChipSchool checks, standard library only. Run from the repo root:  python -m unittest discover tests"""
import pathlib, re, sys, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402  (importing does not write pages)

LAB = (ROOT / "js" / "lab.js").read_text(encoding="utf-8")

# Real TAP-02 netlists taped out on X Layer by other TapeOut projects. Each was graded with eval() on every
# input on 2 Dec 2026 (see build.EXAMPLES), so they pin the lab's simulator to what the chain does.
CHAIN_NETLISTS = {
    "not": "00000002000002",
    "and": "0000000200000300000004000004",
    "or": "000000020000020000000300000400000005000004",
    "xor": "00000002000003000000020000040000000300000400000005000006",
    "half": "0000000200000300000002000004000000030000040000000500000600000004000004",
    "mux": "00000002000002000000030000050000000200000400000006000007",
    "full": "000000020000030000000200000500000003000005000000060000070000000800000400000008000009000000040000090000000a00000b00000005000009",
    "mem": "01000002",
}


def parse(hexstr):
    """TAP-02: NAND = 00 + a(3) + b(3), LATCH = 01 + d(3)."""
    b, gates, i = bytes.fromhex(hexstr), [], 0
    while i < len(b):
        if b[i] == 0:
            gates.append(("NAND", int.from_bytes(b[i + 1:i + 4], "big"), int.from_bytes(b[i + 4:i + 7], "big"))); i += 7
        elif b[i] == 1:
            gates.append(("LATCH", int.from_bytes(b[i + 1:i + 4], "big"))); i += 4
        else:
            raise ValueError("bad opcode at byte %d" % i)
    return gates


def encode(gates):
    """Same as encode() in js/lab.js."""
    out = bytearray()
    for g in gates:
        out += bytes([0 if g[0] == "NAND" else 1])
        for s in g[1:]:
            out += s.to_bytes(3, "big")
    return out.hex()


def sim(gates, inputs, state):
    """Same as sim() in js/lab.js: signals 0, 1, the inputs, then one per gate; LATCH outputs its stored bit."""
    a, k, ns = [0, 1, *inputs], 0, []
    for g in gates:
        if g[0] == "NAND":
            a.append(1 - (a[g[1]] & a[g[2]]))
        else:
            a.append(state[k] if k < len(state) else 0); k += 1
    for g in gates:
        if g[0] == "LATCH":
            ns.append(a[g[1]])
    return a, ns


def lab_levels():
    rows = re.findall(r"\{id:'(\w+)',name:'([^']+)',ins:\[([^\]]*)\],outs:\[([^\]]*)\].*?best:(\d+)\}", LAB)
    names = lambda s: re.findall(r"'([^']+)'", s)
    return {i: dict(name=n, ins=names(a), outs=names(b), best=int(best)) for i, n, a, b, best in rows}


class Levels(unittest.TestCase):
    def test_build_and_lab_agree(self):
        lab = lab_levels()
        self.assertEqual([l["id"] for l in build.LEVELS], list(lab), "level order or ids differ")
        for l in build.LEVELS:
            with self.subTest(level=l["id"]):
                got = lab[l["id"]]
                self.assertEqual((l["name"], l["ins"], l["outs"], l["best"]), (got["name"], got["ins"], got["outs"], got["best"]))

    def test_chain_netlists_pass_with_fewest_gates(self):
        for l in build.LEVELS:
            if l["f"] is None:
                continue
            with self.subTest(level=l["id"]):
                gates = parse(CHAIN_NETLISTS[l["id"]])
                self.assertEqual(encode(gates), CHAIN_NETLISTS[l["id"]], "lab encoding differs from TAP-02")
                self.assertEqual(len(gates), l["best"], "the 'best' gate count is not what the chain circuit uses")
                n = len(l["ins"])
                for x in range(1 << n):
                    v = [(x >> (n - 1 - i)) & 1 for i in range(n)]
                    a, _ = sim(gates, v, [])
                    self.assertEqual(a[len(a) - len(l["outs"]):], l["f"](v), "inputs %s" % v)

    def test_memory_level(self):
        seq = [int(x) for x in re.search(r"id:'mem'.*?seq:\[([\d,]+)\]", LAB).group(1).split(",")]
        gates, st, prev = parse(CHAIN_NETLISTS["mem"]), [0], 0
        for t, d in enumerate(seq):
            a, st = sim(gates, [d], st)
            self.assertEqual(a[-1], prev if t else 0, "beat %d" % t)
            prev = d

    def test_memory_beats_agree_everywhere(self):
        verify = (ROOT / "js" / "verify.js").read_text(encoding="utf-8")
        lab = [int(x) for x in re.search(r"id:'mem'.*?seq:\[([\d,]+)\]", LAB).group(1).split(",")]
        ver = [int(x) for x in re.search(r"mem:.*?seq: \[([\d, ]+)\]", verify).group(1).split(",")]
        self.assertEqual(build.MEM_SEQ, lab)
        self.assertEqual(build.MEM_SEQ, ver)

    def test_marking_data_matches_levels(self):
        import json
        data = {d["id"]: d for d in json.loads(build.level_data())}
        for l in build.LEVELS:
            with self.subTest(level=l["id"]):
                d = data[l["id"]]
                self.assertEqual((d["ins"], d["outs"], d["best"]), (len(l["ins"]), len(l["outs"]), l["best"]))
                if l["f"] is None:
                    self.assertEqual(d["seq"], build.MEM_SEQ)
                else:
                    self.assertEqual(len(d["want"]), 2 ** len(l["ins"]))
                    gates = parse(CHAIN_NETLISTS[l["id"]])   # a real passing circuit must match every wanted row
                    for x, want in enumerate(d["want"]):
                        n = len(l["ins"]); v = [(x >> (n - 1 - i)) & 1 for i in range(n)]
                        a, _ = sim(gates, v, [])
                        self.assertEqual(a[len(a) - len(l["outs"]):], want)

    def test_every_level_has_a_chain_example(self):
        have = {e[0] for e in build.EXAMPLES}
        self.assertEqual(have, {l["id"] for l in build.LEVELS})
        for lv, cpu, cid, gates, _ in build.EXAMPLES:
            self.assertRegex(cpu, r"^0x[0-9a-f]{40}$")
            self.assertEqual(gates, len(parse(CHAIN_NETLISTS[lv])))


class Site(unittest.TestCase):
    def test_pages_are_built_from_build_py(self):
        for name, fn in build.BUILDS:
            with self.subTest(page=name):
                self.assertEqual((ROOT / name).read_text(encoding="utf-8"), fn(), "%s is stale: run python build.py" % name)

    def test_no_outside_requests(self):
        """Nothing may load from another server (DeWEB hosting). Links people click are fine."""
        allowed = ("https://rpc.xlayer.tech", "https://www.oklink.com/xlayer", "http://www.w3.org/", build.SITE)   # build.SITE: canonical links, not loads
        files = [*ROOT.glob("*.html"), *ROOT.glob("css/*.css"), *(p for p in ROOT.glob("js/*.js"))]
        loaders = re.compile(r"""(?:src|href)\s*=\s*["'](https?://[^"']+)|url\(\s*["']?(https?://[^)"']+)|import\(\s*["'](https?://[^"']+)|fetch\(\s*["'](https?://[^"']+)""")
        for p in files:
            text = p.read_text(encoding="utf-8")
            for m in loaders.finditer(text):
                url = next(g for g in m.groups() if g)
                if url.startswith(allowed):
                    continue
                if re.search(r'<a\b[^>]*href=["\']' + re.escape(url), text):
                    continue  # a plain link the reader chooses to follow
                self.fail("%s loads %s" % (p.name, url))

    def test_cpu_addr_is_empty_or_an_address(self):
        self.assertRegex(build.CPU_ADDR, r"^(|0x[0-9a-fA-F]{40})$")


if __name__ == "__main__":
    unittest.main()
