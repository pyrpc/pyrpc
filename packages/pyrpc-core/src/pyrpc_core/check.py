"""Contract drift detection behind ``pyrpc check``.

``pyrpc check`` answers one question: does the committed ``__pyrpc.ts`` still
describe the Python procedures? It regenerates the types in memory, compares
them with each client's committed file, and, when that file is stale,
type-checks the client against the regenerated types so the report names the
call sites the contract change breaks.

Nothing here writes to disk permanently: the regenerated file is swapped in for
the duration of the type check and restored byte for byte afterwards, because
TypeScript resolves ``@pyrpc/types`` through the file's real path.
"""

from __future__ import annotations

import re
import shutil
import subprocess
from dataclasses import dataclass, field, replace
from pathlib import Path

_TYPES_HEADER = re.compile(r"^export type Types = \{$")
_PROCEDURE_HEADER = re.compile(r"^  ([A-Za-z_$][A-Za-z0-9_$]*): \(\(")
_LOCATED_DIAGNOSTIC = re.compile(
    r"^(?P<path>.+?)\((?P<line>\d+),(?P<column>\d+)\): error (?P<code>TS\d+): (?P<message>.*)$"
)
_GLOBAL_DIAGNOSTIC = re.compile(r"^error (?P<code>TS\d+): (?P<message>.*)$")

TYPESCRIPT_TIMEOUT_SECONDS = 300.0


def _normalize_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def _is_doc_line(line: str) -> bool:
    stripped = line.strip()
    return not stripped or stripped.startswith("*") or stripped.startswith("/**")


def procedure_blocks(typescript: str) -> dict[str, str]:
    """Return the generated block for each procedure in a ``__pyrpc.ts`` file.

    Only the ``Types`` interface is read: its blocks carry the parameter and
    return types, which is what a contract change alters. Names are the
    procedure names, so the diff can be reported per procedure rather than as
    one opaque file change.
    """
    lines = _normalize_newlines(typescript).split("\n")
    start = next((i for i, line in enumerate(lines) if _TYPES_HEADER.match(line)), None)
    if start is None:
        return {}
    end = start + 1
    while end < len(lines) and lines[end] != "}":
        end += 1

    starts: list[tuple[int, str]] = []
    for i in range(start + 1, end):
        match = _PROCEDURE_HEADER.match(lines[i])
        if match is None:
            continue
        block_start = i
        while block_start > start + 1 and _is_doc_line(lines[block_start - 1]):
            block_start -= 1
        starts.append((block_start, match.group(1)))

    blocks: dict[str, str] = {}
    for index, (block_start, name) in enumerate(starts):
        block_end = starts[index + 1][0] if index + 1 < len(starts) else end
        blocks[name] = "\n".join(lines[block_start:block_end]).strip()
    return blocks


@dataclass(frozen=True)
class ProcedureDiff:
    """Procedures whose generated TypeScript differs between two files."""

    removed: tuple[str, ...] = ()
    added: tuple[str, ...] = ()
    changed: tuple[str, ...] = ()

    @property
    def empty(self) -> bool:
        return not (self.removed or self.added or self.changed)

    @property
    def count(self) -> int:
        return len(self.removed) + len(self.added) + len(self.changed)


def diff_procedures(committed: str, regenerated: str) -> ProcedureDiff:
    before = procedure_blocks(committed)
    after = procedure_blocks(regenerated)
    return ProcedureDiff(
        removed=tuple(sorted(before.keys() - after.keys())),
        added=tuple(sorted(after.keys() - before.keys())),
        changed=tuple(
            sorted(name for name in before.keys() & after.keys() if before[name] != after[name])
        ),
    )


@dataclass(frozen=True)
class Diagnostic:
    """One TypeScript error, located in a client file."""

    path: str
    line: int
    column: int
    code: str
    message: str


def parse_diagnostics(output: str) -> list[Diagnostic]:
    """Parse ``tsc --pretty false`` output into located errors.

    Summary lines such as ``Found 3 errors.`` and anything else that is not an
    error are dropped: the report is built from the errors themselves.
    """
    diagnostics: list[Diagnostic] = []
    for raw in _normalize_newlines(output).split("\n"):
        line = raw.strip()
        if not line:
            continue
        located = _LOCATED_DIAGNOSTIC.match(line)
        if located is not None:
            diagnostics.append(
                Diagnostic(
                    path=located.group("path"),
                    line=int(located.group("line")),
                    column=int(located.group("column")),
                    code=located.group("code"),
                    message=located.group("message"),
                )
            )
            continue
        global_error = _GLOBAL_DIAGNOSTIC.match(line)
        if global_error is not None:
            diagnostics.append(
                Diagnostic(
                    path="",
                    line=0,
                    column=0,
                    code=global_error.group("code"),
                    message=global_error.group("message"),
                )
            )
    return diagnostics


def find_typescript(client_root: Path) -> Path | None:
    """Locate the client's TypeScript compiler, following npm workspace hoisting.

    Walking up from the client root finds a compiler installed at the workspace
    root, which is where npm puts it for a monorepo.
    """
    for base in (client_root, *client_root.parents):
        candidate = base / "node_modules" / "typescript" / "lib" / "tsc.js"
        if candidate.is_file():
            return candidate
    return None


def typecheck(client_root: Path, *, timeout: float = TYPESCRIPT_TIMEOUT_SECONDS) -> tuple[list[Diagnostic], str | None]:
    """Type-check one client. Returns ``(diagnostics, error)``.

    ``error`` is a failure to run the compiler at all; diagnostics are the
    compiler's own findings. Callers must tell those apart: one is a broken
    environment, the other is a broken contract.
    """
    client_root = client_root.resolve()
    node = shutil.which("node")
    if node is None:
        return [], "Node.js was not found on PATH. `pyrpc check` needs Node 20+ to type-check the client."
    tsc = find_typescript(client_root)
    if tsc is None:
        return [], (
            f"TypeScript is not installed in {client_root} or any parent directory. "
            f"Run `npm install` in the client root."
        )
    if not (client_root / "tsconfig.json").is_file():
        return [], (
            f"{client_root / 'tsconfig.json'} was not found. "
            f"Run `pyrpc dev` in the client root to write it."
        )
    try:
        proc = subprocess.run(
            [node, str(tsc), "--noEmit", "--pretty", "false", "-p", str(client_root)],
            cwd=str(client_root),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        return [], f"TypeScript did not finish within {timeout:.0f}s while checking {client_root}."
    return parse_diagnostics(proc.stdout + proc.stderr), None


@dataclass
class ClientCheck:
    """The result of checking one configured client."""

    root: Path
    types_path: Path
    missing: bool = False
    stale: bool = False
    diff: ProcedureDiff = field(default_factory=ProcedureDiff)
    diagnostics: list[Diagnostic] = field(default_factory=list)
    error: str | None = None
    source_lines: dict[tuple[str, int], str] = field(default_factory=dict)

    @property
    def failed(self) -> bool:
        return self.error is not None or self.stale


def _absolute_path(diagnostic: Diagnostic, base: Path) -> Diagnostic:
    if not diagnostic.path or Path(diagnostic.path).is_absolute():
        return diagnostic
    return replace(diagnostic, path=str(base / diagnostic.path))


def _source_line(path: str, line: int) -> str | None:
    if line < 1:
        return None
    try:
        with open(path, encoding="utf-8", errors="replace") as handle:
            for number, text in enumerate(handle, start=1):
                if number == line:
                    return text.strip()
    except OSError:
        return None
    return None


def check_client(client_root: Path, regenerated: str) -> ClientCheck:
    """Compare one client's committed types with the regenerated ones.

    A stale or missing file is swapped for the regenerated content while the
    client is type-checked, then restored exactly: the check reports what the
    contract change would break without leaving a modified file behind.
    """
    client_root = client_root.resolve()
    types_path = client_root / "__pyrpc.ts"
    check = ClientCheck(root=client_root, types_path=types_path)

    if not client_root.is_dir():
        check.error = f"client root {client_root} does not exist. Fix `clients` in pyrpc.json."
        return check

    try:
        committed = types_path.read_text(encoding="utf-8")
    except FileNotFoundError:
        committed = None
    except OSError as exc:
        check.error = f"could not read {types_path}: {exc}"
        return check

    if committed is not None and _normalize_newlines(committed) == _normalize_newlines(regenerated):
        return check

    check.missing = committed is None
    check.stale = True
    check.diff = diff_procedures(committed or "", regenerated)

    backup = committed.encode("utf-8") if committed is not None else None
    try:
        types_path.write_text(regenerated, encoding="utf-8")
        check.diagnostics, check.error = typecheck(client_root)
    except OSError as exc:
        check.error = f"could not write {types_path}: {exc}"
    finally:
        try:
            if backup is not None:
                types_path.write_bytes(backup)
            elif types_path.exists():
                types_path.unlink()
        except OSError:
            pass

    # tsc reports paths relative to the client root it was given; report them
    # from the project root like every other path pyrpc prints.
    check.diagnostics = [_absolute_path(diagnostic, client_root) for diagnostic in check.diagnostics]
    for diagnostic in check.diagnostics:
        if not diagnostic.path:
            continue
        key = (diagnostic.path, diagnostic.line)
        if key in check.source_lines:
            continue
        text = _source_line(diagnostic.path, diagnostic.line)
        if text is not None:
            check.source_lines[key] = text
    return check


def check_clients(client_roots: list[Path], regenerated: str) -> list[ClientCheck]:
    return [check_client(root, regenerated) for root in client_roots]
