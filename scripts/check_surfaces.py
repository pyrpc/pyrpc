"""Check that pyRPC's surfaces still agree with their sources.

The README, the docs, the MCP distribution, and the skills pack each repeat a
fact about the library. This script catches the drift that is mechanical to
detect: assets that no longer exist, install extras that were renamed, skill
sources that point at another repository, and versions that fell out of lockstep.

Findings are advisory. The script exits 0 unless `--strict` is passed, so the
advisory workflow in `.github/workflows/surfaces.yml` can report drift without
blocking a change. See `.agents/surfaces.md` for the map and for what stays a
review decision.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# `@pyrpc/mcp` is the standalone MCP distribution and versions on its own.
STANDALONE_NPM = {"@pyrpc/mcp"}

# The only skill repository the README and docs may install from.
ALLOWED_SKILL_SOURCES = {"pyrpc/skills"}

SKILL_INSTALL = re.compile(r"skills\s+add\s+([^\s`'\"#)]+)")
EXTRA_REF = re.compile(r"pyrpc-core\[([a-z][a-z0-9_,]*)\]")
IMAGE_REF = re.compile(r'(?:src|srcset)="([^"]+)"')

# Markdown and MDX files that repeat facts about the library.
DOC_GLOBS = (
    "README.md",
    "docs/README.md",
    "docs/content/docs/**/*.mdx",
    ".agents/*.md",
    ".agents/skills/*/SKILL.md",
)

SEVERITY = "warning"


class Finding:
    def __init__(self, check: str, message: str) -> None:
        self.check = check
        self.message = message

    def __str__(self) -> str:
        return f"{SEVERITY}: {self.check}: {self.message}"


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def doc_files() -> list[Path]:
    files: list[Path] = []
    for pattern in DOC_GLOBS:
        files.extend(path for path in sorted(ROOT.glob(pattern)) if path.is_file())
    return files


def package_version(path: Path) -> str:
    data = tomllib.loads(path.read_text())
    project = data.get("project", {})
    if not isinstance(project, dict):
        return ""
    return str(project.get("version", ""))


def npm_version(path: Path) -> tuple[str, str]:
    data = json.loads(path.read_text())
    return str(data.get("name", "")), str(data.get("version", ""))


def workspace_version() -> str:
    return package_version(ROOT / "pyproject.toml")


def check_readme_assets() -> list[Finding]:
    """Every local asset the README points at must exist."""
    readme = ROOT / "README.md"
    findings: list[Finding] = []
    for target in IMAGE_REF.findall(readme.read_text()):
        if "://" in target or target.startswith("data:"):
            continue
        if not (ROOT / target).exists():
            findings.append(Finding("readme-asset", f"{target} does not exist"))
    return findings


def check_extras() -> list[Finding]:
    """Every adapter extra named in prose must exist in pyrpc-core."""
    core = ROOT / "packages" / "pyrpc-core" / "pyproject.toml"
    data = tomllib.loads(core.read_text())
    extras = set(data.get("project", {}).get("optional-dependencies", {}))
    findings: list[Finding] = []
    for path in doc_files():
        for group in EXTRA_REF.findall(path.read_text()):
            for extra in re.split(r"[,\s]+", group):
                if extra and extra not in extras:
                    findings.append(
                        Finding(
                            "extra",
                            f"{rel(path)} names pyrpc-core[{extra}], "
                            f"known extras: {', '.join(sorted(extras))}",
                        )
                    )
    return findings


def check_skill_sources() -> list[Finding]:
    """Every skill install command must name a real repository."""
    findings: list[Finding] = []
    for path in doc_files():
        for source in SKILL_INSTALL.findall(path.read_text()):
            if source not in ALLOWED_SKILL_SOURCES:
                findings.append(
                    Finding(
                        "skill-source",
                        f"{rel(path)} installs from {source}, "
                        f"allowed: {', '.join(sorted(ALLOWED_SKILL_SOURCES))}",
                    )
                )
    return findings


def check_versions() -> list[Finding]:
    """The workspace version is the version every package follows."""
    expected = workspace_version()
    findings: list[Finding] = []
    if not expected:
        return [Finding("version", "pyproject.toml has no project version")]

    for path in sorted(ROOT.glob("packages/*/pyproject.toml")):
        found = package_version(path)
        if found != expected:
            findings.append(
                Finding("version", f"{rel(path)} is {found}, workspace is {expected}")
            )

    for path in sorted(ROOT.glob("packages/*/package.json")):
        name, found = npm_version(path)
        if name in STANDALONE_NPM:
            continue
        if found != expected:
            findings.append(
                Finding("version", f"{rel(path)} is {found}, workspace is {expected}")
            )
    return findings


def check_server_json() -> list[Finding]:
    """The MCP registry entry follows the workspace version and the repository."""
    path = ROOT / "server.json"
    data = json.loads(path.read_text())
    findings: list[Finding] = []
    expected = workspace_version()
    if data.get("version") != expected:
        findings.append(
            Finding(
                "server-json",
                f"version is {data.get('version')}, workspace is {expected}",
            )
        )
    repository = data.get("repository", {})
    url = str(repository.get("url", "")) if isinstance(repository, dict) else ""
    if not url.rstrip("/").endswith("github.com/pyrpc/pyrpc"):
        findings.append(
            Finding("server-json", f"repository url is {url!r}, expected this repo")
        )
    return findings


CHECKS = (
    ("README assets", check_readme_assets),
    ("adapter extras", check_extras),
    ("skill sources", check_skill_sources),
    ("versions", check_versions),
    ("server.json", check_server_json),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--strict",
        action="store_true",
        help="exit 1 when there are findings instead of 0",
    )
    args = parser.parse_args()

    findings: list[Finding] = []
    for _, check in CHECKS:
        findings.extend(check())

    print(f"surfaces: {len(CHECKS)} checks, {len(findings)} findings")
    for finding in findings:
        print(f"  {finding}")

    if findings and args.strict:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
