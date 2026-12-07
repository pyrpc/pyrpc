"""Tests for the `pyrpc check` contract drift gate.

The gate has three moving parts: reading procedures out of generated
TypeScript, the regeneration/type-check/restore cycle, and the report. Each is
tested without needing Node, except the TypeScript lookup itself.
"""

import json
import os
from pathlib import Path

import pyrpc_core.check as check_mod
import pyrpc_core.cli as cli_mod
import pytest
from pyrpc_codegen import generate_typescript_client
from pyrpc_core.check import (
    diff_procedures,
    find_typescript,
    parse_diagnostics,
    procedure_blocks,
)
from rich.console import Console
from typer.testing import CliRunner

runner = CliRunner()


@pytest.fixture(autouse=True)
def wide_console(monkeypatch):
    """CI widths wrap long paths mid-segment; assert on unwrapped output."""
    monkeypatch.setattr(cli_mod, "console", Console(width=200))


def _schema(name: str, *, doc: str = "", kind: str = "query", param: str | None = None) -> dict:
    parameters = []
    if param is not None:
        parameters.append(
            {"name": param, "type": "<class 'int'>", "required": True, "default": None, "schema_": None}
        )
    return {
        "name": name,
        "doc": doc,
        "kind": kind,
        "parameters": parameters,
        "return_type": "<class 'str'>",
        "return_schema": None,
    }


def _generate(*names: str) -> str:
    return generate_typescript_client({name: _schema(name) for name in names})


# ── reading procedures out of generated output ───────────────────────────────

def test_procedure_blocks_reads_every_procedure_with_its_doc():
    content = generate_typescript_client(
        {
            "get_user": _schema("get_user", doc="Fetch one user.", param="user_id"),
            "ping": _schema("ping", kind="mutation"),
        }
    )
    blocks = procedure_blocks(content)

    assert set(blocks) == {"get_user", "ping"}
    assert "user_id: number" in blocks["get_user"]
    assert "Fetch one user." in blocks["get_user"]
    assert 'readonly _pyrpcKind: "mutation"' in blocks["ping"]


def test_procedure_blocks_ignores_files_without_a_types_interface():
    assert procedure_blocks("export const x = 1\n") == {}


def test_diff_reports_removed_added_and_changed_procedures():
    before = _generate("get_user", "create_user", "delete_user")
    after = _generate("fetch_user", "create_user")

    diff = diff_procedures(before, after)

    assert diff.removed == ("delete_user", "get_user")
    assert diff.added == ("fetch_user",)
    assert diff.changed == ()
    assert diff.count == 3


def test_diff_reports_a_signature_change_as_changed():
    before = generate_typescript_client({"get_user": _schema("get_user")})
    after = generate_typescript_client({"get_user": _schema("get_user", param="user_id")})

    diff = diff_procedures(before, after)

    assert diff.changed == ("get_user",)
    assert diff.removed == () and diff.added == ()


def test_diff_reports_a_docstring_change_as_changed():
    before = generate_typescript_client({"ping": _schema("ping", doc="Old words.")})
    after = generate_typescript_client({"ping": _schema("ping", doc="New words.")})

    assert diff_procedures(before, after).changed == ("ping",)


def test_diff_of_identical_files_is_empty():
    content = _generate("ping")
    assert diff_procedures(content, content).empty


def test_diff_tolerates_crlf_committed_files():
    content = _generate("ping").replace("\n", "\r\n")
    assert diff_procedures(content, _generate("ping")).empty


# ── TypeScript diagnostics ───────────────────────────────────────────────────

def test_parse_diagnostics_keeps_located_errors_only():
    output = (
        "src/app/page.tsx(24,14): error TS2339: Property 'get_user' does not exist on type 'Types'.\n"
        "Found 1 error in src/app/page.tsx:24\n"
        "\n"
    )

    diagnostics = parse_diagnostics(output)

    assert len(diagnostics) == 1
    assert diagnostics[0].path == "src/app/page.tsx"
    assert (diagnostics[0].line, diagnostics[0].column) == (24, 14)
    assert diagnostics[0].code == "TS2339"
    assert "get_user" in diagnostics[0].message


def test_parse_diagnostics_keeps_windows_style_paths():
    output = r"C:\repo\web\src\page.tsx(3,1): error TS2304: Cannot find name 'api'."
    diagnostics = parse_diagnostics(output)
    assert diagnostics[0].path == r"C:\repo\web\src\page.tsx"
    assert diagnostics[0].line == 3


def test_parse_diagnostics_keeps_unlocated_errors():
    diagnostics = parse_diagnostics("error TS5083: Cannot read file 'tsconfig.json'.\n")
    assert diagnostics[0].path == ""
    assert diagnostics[0].code == "TS5083"


def test_find_typescript_walks_up_to_the_workspace_root(tmp_path):
    client = tmp_path / "apps" / "web"
    client.mkdir(parents=True)
    tsc = tmp_path / "node_modules" / "typescript" / "lib" / "tsc.js"
    tsc.parent.mkdir(parents=True)
    tsc.write_text("// tsc\n", encoding="utf-8")

    assert find_typescript(client) == tsc


def test_find_typescript_returns_none_when_absent(tmp_path):
    assert find_typescript(tmp_path) is None


# ── the regeneration / type-check / restore cycle ───────────────────────────

def test_in_sync_client_is_not_type_checked(tmp_path, monkeypatch):
    content = _generate("ping")
    (tmp_path / "__pyrpc.ts").write_text(content, encoding="utf-8")

    def fail(*_args, **_kwargs):
        raise AssertionError("type check must not run when the types are in sync")

    monkeypatch.setattr(check_mod, "typecheck", fail)
    result = check_mod.check_client(tmp_path, content)

    assert result.failed is False
    assert result.stale is False
    assert (tmp_path / "__pyrpc.ts").read_text(encoding="utf-8") == content


def test_stale_client_is_checked_against_the_new_types_then_restored(tmp_path, monkeypatch):
    committed = _generate("get_user")
    regenerated = _generate("fetch_user")
    (tmp_path / "__pyrpc.ts").write_text(committed, encoding="utf-8")
    seen: list[str] = []

    def fake_typecheck(root: Path, **_kwargs):
        seen.append((root / "__pyrpc.ts").read_text(encoding="utf-8"))
        return [], None

    monkeypatch.setattr(check_mod, "typecheck", fake_typecheck)
    result = check_mod.check_client(tmp_path, regenerated)

    assert result.failed is True
    assert result.stale is True
    assert result.missing is False
    assert result.diff.removed == ("get_user",)
    # The type check saw the new contract, not the committed one.
    assert seen == [regenerated]
    # The user's file is byte-for-byte what it was.
    assert (tmp_path / "__pyrpc.ts").read_text(encoding="utf-8") == committed


def test_missing_client_root_is_reported_as_a_config_error(tmp_path, monkeypatch):
    monkeypatch.setattr(
        check_mod, "typecheck", lambda root, **_kwargs: pytest.fail("no client to check")
    )
    result = check_mod.check_client(tmp_path / "nope", _generate("ping"))

    assert result.error is not None
    assert "client root" in result.error and "pyrpc.json" in result.error


def test_missing_types_file_is_reported_and_not_left_behind(tmp_path, monkeypatch):
    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([], None))
    result = check_mod.check_client(tmp_path, _generate("ping"))

    assert result.missing is True
    assert result.stale is True
    assert not (tmp_path / "__pyrpc.ts").exists()


def test_type_check_failure_still_restores_the_committed_file(tmp_path, monkeypatch):
    committed = _generate("get_user")
    (tmp_path / "__pyrpc.ts").write_text(committed, encoding="utf-8")

    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([], "Node.js was not found"))
    result = check_mod.check_client(tmp_path, _generate("fetch_user"))

    assert result.error == "Node.js was not found"
    assert (tmp_path / "__pyrpc.ts").read_text(encoding="utf-8") == committed


def test_diagnostics_relative_to_the_client_are_resolved(tmp_path, monkeypatch):
    """tsc prints paths relative to the client root; the report needs absolute ones."""
    client = tmp_path / "web"
    client.mkdir()
    (client / "__pyrpc.ts").write_text(_generate("get_user"), encoding="utf-8")
    (client / "page.tsx").write_text("api.get_user(1)\n", encoding="utf-8")
    relative = check_mod.Diagnostic(
        path="page.tsx", line=1, column=5, code="TS2339", message="Property 'get_user' does not exist"
    )

    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([relative], None))
    result = check_mod.check_client(client, _generate("fetch_user"))

    assert result.diagnostics[0].path == str(client / "page.tsx")
    assert result.source_lines[(str(client / "page.tsx"), 1)] == "api.get_user(1)"


def test_call_site_source_lines_are_collected(tmp_path, monkeypatch):
    committed = _generate("get_user")
    (tmp_path / "__pyrpc.ts").write_text(committed, encoding="utf-8")
    page = tmp_path / "page.tsx"
    page.write_text("const a = 1\nconst user = api.get_user(1)\n", encoding="utf-8")
    diagnostic = check_mod.Diagnostic(
        path=str(page), line=2, column=15, code="TS2339", message="Property 'get_user' does not exist"
    )

    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([diagnostic], None))
    result = check_mod.check_client(tmp_path, _generate("fetch_user"))

    assert result.source_lines[(str(page), 2)] == "const user = api.get_user(1)"


# ── the command ─────────────────────────────────────────────────────────────

def _wire_config(monkeypatch, cfg: dict, cfg_path: Path, schemas: dict) -> None:
    monkeypatch.setattr(cli_mod, "_find_config", lambda: cfg_path)
    monkeypatch.setattr(cli_mod, "_read_config", lambda: cfg)
    monkeypatch.setattr(cli_mod, "_import_module", lambda module: None)
    monkeypatch.setattr(cli_mod, "_lazy_core", lambda: (None, lambda router: schemas))
    monkeypatch.setattr(cli_mod, "get_registry_schema", lambda router: schemas, raising=False)
    monkeypatch.setattr(cli_mod, "default_router", None, raising=False)


def _config(client_root: Path) -> dict:
    return {
        "backend": {"framework": "fastapi", "entrypoint": "main:app"},
        "clients": [{"framework": "Next.js", "root": str(client_root)}],
    }


def test_check_reports_no_config_file(tmp_path, monkeypatch):
    monkeypatch.setattr(cli_mod, "_find_config", lambda: None)
    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "No pyrpc.json found" in result.output
    assert "`pyrpc dev`" in result.output


def test_check_reports_invalid_backend(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    cfg_path.write_text("{}", encoding="utf-8")
    monkeypatch.setattr(cli_mod, "_find_config", lambda: cfg_path)
    monkeypatch.setattr(cli_mod, "_read_config", lambda: {})
    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "has no valid backend section" in result.output
    assert "--reconfigure" in result.output


def test_check_reports_no_clients(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    cfg = {"backend": {"framework": "fastapi", "entrypoint": "main:app"}}
    cfg_path.write_text(json.dumps(cfg), encoding="utf-8")
    monkeypatch.setattr(cli_mod, "_find_config", lambda: cfg_path)
    monkeypatch.setattr(cli_mod, "_read_config", lambda: cfg)
    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "declares no clients" in result.output


def test_check_reports_no_procedures(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    _wire_config(monkeypatch, _config(tmp_path), cfg_path, {})
    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "No procedures registered" in result.output
    assert "types_module" in result.output


def test_check_passes_when_the_committed_types_match(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    schemas = {"ping": _schema("ping")}
    (tmp_path / "__pyrpc.ts").write_text(generate_typescript_client(schemas), encoding="utf-8")
    _wire_config(monkeypatch, _config(tmp_path), cfg_path, schemas)
    monkeypatch.setattr(
        check_mod, "typecheck", lambda root, **_kwargs: pytest.fail("in sync must not type check")
    )

    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 0, result.output
    assert "types in sync" in result.output
    assert "1 procedure," in result.output


def test_check_fails_with_procedure_names_and_call_sites(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    client = tmp_path / "web"
    client.mkdir()
    (client / "__pyrpc.ts").write_text(generate_typescript_client({"get_user": _schema("get_user")}), encoding="utf-8")
    page = client / "page.tsx"
    page.write_text("const user = await api.get_user(1)\n", encoding="utf-8")

    schemas = {"fetch_user": _schema("fetch_user", param="user_id")}
    _wire_config(monkeypatch, _config(client), cfg_path, schemas)
    diagnostic = check_mod.Diagnostic(
        path=str(page), line=1, column=26, code="TS2339", message="Property 'get_user' does not exist"
    )
    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([diagnostic], None))

    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1, result.output
    assert "is out of date" in result.output
    assert "removed: get_user" in result.output
    assert "added: fetch_user" in result.output
    assert "1 call site break" in result.output
    assert "web/page.tsx:1:26" in result.output
    assert "const user = await api.get_user(1)" in result.output
    assert "Run `pyrpc dev` to regenerate the types" in result.output


def test_check_reports_the_diff_even_when_the_type_check_cannot_run(tmp_path, monkeypatch):
    """A missing toolchain must not hide which procedures changed."""
    client = tmp_path / "web"
    client.mkdir()
    (client / "__pyrpc.ts").write_text(_generate("get_user"), encoding="utf-8")
    cfg = {
        "backend": {"framework": "fastapi", "entrypoint": "main:app"},
        "clients": [{"framework": "Next.js", "root": str(client)}],
    }
    cfg_path = tmp_path / "pyrpc.json"
    cfg_path.write_text(json.dumps(cfg), encoding="utf-8")
    _wire_config(monkeypatch, cfg, cfg_path, {"fetch_user": _schema("fetch_user")})
    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([], "Node.js was not found"))

    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "removed: get_user" in result.output
    assert "added: fetch_user" in result.output
    assert "Node.js was not found" in result.output


def test_check_resolves_a_relative_client_root(tmp_path, monkeypatch):
    """Regression: a relative root made tsc resolve its project outside the client."""
    monkeypatch.chdir(tmp_path)
    client = tmp_path / "web"
    client.mkdir()
    (client / "__pyrpc.ts").write_text(_generate("get_user"), encoding="utf-8")
    cfg = {
        "backend": {"framework": "fastapi", "entrypoint": "main:app"},
        "clients": [{"framework": "Next.js", "root": "./web"}],
    }
    cfg_path = tmp_path / "pyrpc.json"
    cfg_path.write_text(json.dumps(cfg), encoding="utf-8")
    _wire_config(monkeypatch, cfg, cfg_path, {"fetch_user": _schema("fetch_user")})
    seen: list[Path] = []

    def fake_typecheck(root: Path, **_kwargs):
        seen.append(root)
        return [], None

    monkeypatch.setattr(check_mod, "typecheck", fake_typecheck)
    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1, result.output
    assert seen == [client]
    assert "web/__pyrpc.ts is out of date" in result.output


def test_check_reports_a_missing_typescript_install(tmp_path, monkeypatch):
    cfg_path = tmp_path / "pyrpc.json"
    client = tmp_path / "web"
    client.mkdir()
    (client / "__pyrpc.ts").write_text(generate_typescript_client({"get_user": _schema("get_user")}), encoding="utf-8")
    _wire_config(monkeypatch, _config(client), cfg_path, {"fetch_user": _schema("fetch_user")})

    result = runner.invoke(cli_mod.app, ["check"])

    assert result.exit_code == 1
    assert "web/__pyrpc.ts" in result.output
    assert "TypeScript is not installed" in result.output or "Node.js was not found" in result.output
    assert "Run `pyrpc dev` to regenerate the types" in result.output
    # The committed file is untouched even when the toolchain is missing.
    assert "get_user" in (client / "__pyrpc.ts").read_text(encoding="utf-8")


def test_check_never_leaves_a_modified_types_file(tmp_path, monkeypatch):
    """Regression guard: the gate must be safe to run on a developer machine."""
    cfg_path = tmp_path / "pyrpc.json"
    client = tmp_path / "web"
    client.mkdir()
    committed = generate_typescript_client({"get_user": _schema("get_user")})
    (client / "__pyrpc.ts").write_text(committed, encoding="utf-8")
    _wire_config(monkeypatch, _config(client), cfg_path, {"fetch_user": _schema("fetch_user")})
    monkeypatch.setattr(check_mod, "typecheck", lambda root, **_kwargs: ([], None))

    runner.invoke(cli_mod.app, ["check"])

    assert (client / "__pyrpc.ts").read_text(encoding="utf-8") == committed
    assert os.path.exists(client / "__pyrpc.ts")
