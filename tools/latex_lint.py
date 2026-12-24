"""Find maths with letter runs that look like LaTeX commands missing their backslash (e.g. 'xinmathbb R', '$x^2ge0$').
Code blocks and `code` are left out.
usage: python3 tools/latex_lint.py [FILE or FOLDER ...]   (with nothing given, it checks every .md file under content/)
Exits with code 1 if it finds anything suspect."""
import os, re, sys
CMDS = "mathbb mathcal mathrm operatorname overline lvert rvert qquad quad frac sqrt cdot ldots dots infty subseteq subsetneq supseteq varnothing emptyset setminus notin forall exists implies iff lambda alpha beta gamma delta varepsilon epsilon theta sigma tau omega times langle rangle begin pmatrix aligned cases mid neq equiv pmod bmod cup cap circ".split()
SHORT = ["in", "ge", "le", "geq", "leq", "to", "pi"]


def md_files(targets):
    for t in targets:
        if os.path.isdir(t):
            for d, subdirs, files in os.walk(t):
                subdirs.sort()
                for f in sorted(files):
                    if f.endswith(".md"):
                        yield os.path.join(d, f)
        else:
            yield t


def blank(m):
    """The same text with everything but the line breaks replaced by spaces, so that line numbers stay right."""
    return re.sub(r"[^\n]", " ", m.group(0))


def without_code(s):
    s = re.sub(r"^([ \t>]*(?:[-*+]|\d+[.)])?[ \t]*)(`{3,}|~{3,})[^\n]*\n.*?^[ \t>]*\2[`~]*[ \t]*$", blank, s, flags=re.S | re.M)
    s = re.sub(r"\\[\\$`]", lambda m: m.group(0) if m.group(0) == "\\\\" else "  ", s)
    return re.sub(r"(?<!`)(`+)(?!`)[^\n]*?[^`\n](?<!`)\1(?!`)", blank, s)


root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
targets = sys.argv[1:] or [os.path.relpath(os.path.join(root, "content"))]
tot = 0
for f in md_files(targets):
    with open(f, encoding="utf-8") as fh:
        s = without_code(fh.read())
    for m in re.finditer(r"\$\$(.+?)\$\$|\$([^$\n]+?)\$", s, re.S):
        math = m.group(1) or m.group(2)
        t = re.sub(r"\\(begin|end)\{[a-z*]+\}", " ", math)
        t = re.sub(r"\\(text|operatorname|mathrm|textbf|mathbf|mathit|textit)\{[^}]*\}", " ", t)
        t = re.sub(r"\\[a-zA-Z]+", " ", t)
        hits = []
        for w in re.findall(r"[a-zA-Z]{2,}", t):
            if any(c in w for c in CMDS) or (len(w) <= 6 and any(re.fullmatch(r"[a-z]?" + c + r"[a-z0-9]?", w) for c in SHORT) and w not in ("in",)):
                hits.append(w)
        if re.search(r"(?<![\\a-zA-Z])in(?=mathbb|\s*\\mathbb)", math) or re.search(r"(?<!\\no)(?<!\\)[a-z]in(mathbb|\\mathbb)", math):
            hits.append("in")
        if hits:
            tot += 1
            line = s.count("\n", 0, m.start()) + 1
            print(f"{f}:{line}: {hits} :: {math[:120]!r}")
print("suspect spans:", tot)
sys.exit(1 if tot else 0)
