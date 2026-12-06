"""Verify the Python code blocks embedded in the docs.

Three levels of enforcement, so docs cannot rot silently:

1. Every ```python fence in docs/content/docs/**/*.mdx must be valid
   Python syntax (ast.parse). Illustrative pseudo-code may opt out with
   an explicit ```python nocheck info string; opting out is visible and
   greppable, unlike silent breakage.
2. Fences marked ```python test are executed in a fresh namespace.
   They must be self-contained (imports included) and side-effect free
   enough to run in CI. Convention: use them for complete snippets such
   as server definitions from the quickstart.

3. TypeScript and JavaScript fences are syntax-checked with the TypeScript
   compiler. Partial snippets may use an explicit nocheck marker.

A fence that is counted but cannot be closed is a failure, so an unclosed
opening cannot silently shrink the checked set.
"""

import ast
import json
import re
import subprocess
import sys
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs" / "content" / "docs"

FENCE = re.compile(r"```(python[^\n]*)\n(.*?)(?=```)", re.DOTALL)
TS_FENCE = re.compile(
    r"^[ \t]*```(typescript|tsx|ts|js)(?=[ \t\n])([^\n]*)\n(.*?)^[ \t]*```[ \t]*$",
    re.DOTALL | re.MULTILINE,
)
TS_FENCE_OPEN = re.compile(
    r"^[ \t]*```(typescript|tsx|ts|js)(?=[ \t\n])", re.MULTILINE
)

failures: list[str] = []
parsed = executed = skipped = 0
ts_blocks = ts_skipped = ts_unclosed = 0
ts_snippets: list[dict[str, str | int]] = []


def check_file(path: Path) -> None:
    global parsed, executed, skipped, ts_blocks, ts_skipped, ts_unclosed
    text = path.read_text(encoding="utf-8")
    rel = path.relative_to(DOCS.parent.parent.parent)
    openings = list(TS_FENCE_OPEN.finditer(text))
    closed: set[int] = set()
    for match in TS_FENCE.finditer(text):
        closed.add(match.start())
        ts_blocks += 1
        if "nocheck" in match.group(2).split():
            ts_skipped += 1
            continue
        ts_snippets.append({
            "path": str(rel),
            "line": text.count("\n", 0, match.start()) + 1,
            "language": match.group(1),
            "code": match.group(3),
        })
    for opening in openings:
        if opening.start() in closed:
            continue
        ts_unclosed += 1
        line = text.count("\n", 0, opening.start()) + 1
        failures.append(
            f"{rel}:{line}: TypeScript fence is not closed or is nested inside another fence"
        )
    for match in FENCE.finditer(text):
        info = match.group(1).strip()
        code = match.group(2)
        label = f"{rel}: {info or 'python'}"

        if "nocheck" in info:
            skipped += 1
            continue

        try:
            tree = ast.parse(code)
        except SyntaxError as e:
            failures.append(f"{label}: SyntaxError: {e.msg} (line {e.lineno})")
            continue
        parsed += 1

        if "test" in info.split():
            namespace: dict = {"__name__": "__docs__"}
            try:
                exec(compile(tree, str(rel), "exec"), namespace)  # noqa: S102
            except Exception as e:  # noqa: BLE001 - report any snippet failure
                failures.append(
                    f"{label}: {type(e).__name__}: {e}"
                )
                continue
            executed += 1


def main() -> int:
    files = sorted(DOCS.rglob("*.mdx"))
    for path in files:
        check_file(path)

    if ts_snippets:
        try:
            result = subprocess.run(
                ["node", str(Path(__file__).with_name("check_ts_fences.cjs"))],
                input=json.dumps(ts_snippets), text=True, capture_output=True,
                check=False, timeout=120,
            )
            if result.returncode:
                output = (result.stdout + result.stderr).splitlines()
                failures.extend(output or ["TypeScript check failed without output"])
        except subprocess.TimeoutExpired:
            failures.append("TypeScript check timed out after 120 seconds")
        except OSError as exc:
            failures.append(f"TypeScript check could not start: {exc}")

    print(f"{len(files)} mdx files | python fences: {parsed} parsed, "
          f"{executed} executed, {skipped} nocheck | ts/js fences: "
          f"{ts_blocks - ts_skipped} parsed, {ts_skipped} nocheck, "
          f"{ts_unclosed} unclosed")

    if failures:
        print(f"\n{len(failures)} failure(s):")
        for f in failures:
            print(f"  FAIL {f}")
        return 1
    print("all docs code fences verified")
    return 0


if __name__ == "__main__":
    sys.exit(main())
