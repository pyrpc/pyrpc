"""Validate the repository's agent instruction files.

Checks that every skill under `.agents/skills/` follows the Agent Skills format,
is listed in `.agents/AGENTS.md`, and that repository paths cited in agent docs
still exist. Also verifies the root discovery pointer. Runs without third-party
dependencies so it can gate CI cheaply.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS_DIR = ROOT / ".agents" / "skills"
ROOT_AGENTS_FILE = ROOT / "AGENTS.md"
AGENTS_FILE = ROOT / ".agents" / "AGENTS.md"
STANDARD_DOCS = (ROOT_AGENTS_FILE, AGENTS_FILE, ROOT / "PYRPC.md")

REQUIRED_FIELDS = {"name", "description"}
ALLOWED_FIELDS = REQUIRED_FIELDS | {
    "license",
    "compatibility",
    "metadata",
    "allowed-tools",
}
NAME_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DESCRIPTION_LIMIT = 1024

CODE_SPAN = re.compile(r"`([^`\n]+)`")
CODE_FENCE = re.compile(r"^```.*?^```", re.MULTILINE | re.DOTALL)
PATH_ROOTS = (
    "packages/",
    "scripts/",
    "docs/",
    "examples/",
    "architecture/",
    ".agents/",
    ".github/",
)
PATH_CHARS = re.compile(r"^[A-Za-z0-9_.\-/]+$")
SKIP_MARKERS = ("<", ">", "{", "}", "*", "$", "|", " ")


def parse_frontmatter(text: str) -> tuple[dict[str, str] | None, str | None]:
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None, "missing opening '---'"
    end = next((i for i in range(1, len(lines)) if lines[i].strip() == "---"), None)
    if end is None:
        return None, "missing closing '---'"

    fields: dict[str, str] = {}
    current: str | None = None
    for raw in lines[1:end]:
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if raw[0] in " \t" and current is not None:
            fields[current] = f"{fields[current]} {raw.strip()}".strip()
            continue
        if ":" not in raw:
            return None, f"unparseable line: {raw!r}"
        key, value = raw.split(":", 1)
        current = key.strip()
        fields[current] = value.strip().strip("\"'")
    return fields, None


def cited_paths(text: str) -> set[str]:
    text = CODE_FENCE.sub("", text)
    found: set[str] = set()
    for span in CODE_SPAN.findall(text):
        candidate = span.strip().rstrip("/")
        if not candidate.startswith(PATH_ROOTS):
            continue
        if any(marker in candidate for marker in SKIP_MARKERS):
            continue
        if not PATH_CHARS.fullmatch(candidate):
            continue
        found.add(candidate)
    return found


def check_skill_metadata(path: Path, errors: list[str]) -> str | None:
    fields, problem = parse_frontmatter(path.read_text(encoding="utf-8"))
    if fields is None:
        errors.append(f"{path.relative_to(ROOT)}: {problem}")
        return None

    name = fields.get("name", "")
    description = fields.get("description", "")
    label = path.relative_to(ROOT)

    unknown = set(fields) - ALLOWED_FIELDS
    if unknown:
        errors.append(f"{label}: unsupported frontmatter keys {sorted(unknown)}")
    missing = REQUIRED_FIELDS - set(fields)
    if missing:
        errors.append(f"{label}: missing frontmatter keys {sorted(missing)}")
    if name and not NAME_PATTERN.fullmatch(name):
        errors.append(f"{label}: name {name!r} is not lowercase kebab-case")
    if name != path.parent.name:
        errors.append(f"{label}: name {name!r} must match directory {path.parent.name!r}")
    if not description:
        errors.append(f"{label}: description is empty")
    elif len(description) > DESCRIPTION_LIMIT:
        errors.append(
            f"{label}: description is {len(description)} characters, limit is {DESCRIPTION_LIMIT}"
        )
    elif "use when" not in description.lower():
        errors.append(f"{label}: description must state a trigger with 'Use when'")
    return name or None


def check_paths(path: Path, errors: list[str]) -> int:
    checked = 0
    for candidate in sorted(cited_paths(path.read_text(encoding="utf-8"))):
        checked += 1
        if not (ROOT / candidate).exists():
            errors.append(f"{path.relative_to(ROOT)}: cited path not found: {candidate}")
    return checked


def main() -> int:
    errors: list[str] = []

    if not SKILLS_DIR.is_dir():
        print(f"error: {SKILLS_DIR.relative_to(ROOT)} does not exist")
        return 1

    skill_files = sorted(SKILLS_DIR.glob("*/SKILL.md"))
    if not skill_files:
        print("error: no skills found under .agents/skills/")
        return 1

    root_agents_text = ROOT_AGENTS_FILE.read_text(encoding="utf-8")
    if ".agents/AGENTS.md" not in root_agents_text:
        errors.append("AGENTS.md: must point to .agents/AGENTS.md")

    agents_text = AGENTS_FILE.read_text(encoding="utf-8")
    names: list[str] = []
    for skill_file in skill_files:
        name = check_skill_metadata(skill_file, errors)
        if name:
            names.append(name)
            if f"`{name}`" not in agents_text:
                errors.append(f".agents/AGENTS.md: skill {name!r} is not listed in the skills table")

    skill_docs = sorted(SKILLS_DIR.rglob("*.md"))
    path_count = sum(check_paths(doc, errors) for doc in STANDARD_DOCS)
    path_count += sum(check_paths(doc, errors) for doc in skill_docs)

    if errors:
        print("agent docs check failed:")
        for error in errors:
            print(f"  {error}")
        return 1

    print(
        f"agent docs ok: {len(skill_files)} skills, {path_count} cited paths verified"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
