# Python tests

- pytest runs with `asyncio_mode = "auto"` from root `pyproject.toml`, so async
  tests do not need an explicit marker. Follow the surrounding file if it
  already uses `@pytest.mark.asyncio`.
- Run `uv run pytest packages/<package>/tests -q`, or add `-k <name>` for one
  case.
- Import through the package's public module or the module under test. The
  pytest `pythonpath` maps each `packages/<package>/src`.
- Use `tmp_path`, `monkeypatch`, and framework test clients the way neighboring
  tests do. Django tests use `packages/pyrpc-django-adapter/tests/conftest.py`;
  core and the other adapters configure inline.
- Assert observable protocol behavior: result, error code, error message or
  field, and status. Do not assert private call order unless order is the
  contract.
- Keep unit tests off the network. CLI and watcher tests use temporary
  directories and process boundaries; subprocess tests belong where neighbors
  already do that.
- The coverage floor is 78 percent across the five Python packages. Add
  coverage when adding code and never lower the floor. A focused run does not
  prove the floor, so run the coverage command from `CONTRIBUTING.md` when the
  diff adds substantial untested lines or touches a coverage-gated path.

The branch is complete when each changed behavior has focused coverage and its
targeted test passes.
