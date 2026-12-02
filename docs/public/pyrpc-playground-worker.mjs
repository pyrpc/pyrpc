import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const PYRPC_VERSION = "0.14.0";

const BOOT = `
import json

import pyrpc_core
from pyrpc_core import default_router, get_registry_schema, handle_request


def pyrpc_playground_load(source):
    default_router._procedures.clear()
    namespace = {"__name__": "pyrpc_playground"}
    exec(compile(source, "server.py", "exec"), namespace)
    return json.dumps(
        {
            name: json.loads(schema.model_dump_json())
            for name, schema in get_registry_schema(default_router).items()
        }
    )


async def pyrpc_playground_call(method, params_json):
    payload = {"id": method, "method": method, "params": json.loads(params_json)}
    return json.dumps(await handle_request(payload, router=default_router))
`;

let pyodidePromise = null;

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
      await pyodide.loadPackage(["pydantic", "httpx", "anyio", "micropip"]);
      // pyrpc-core publishes a pure Python wheel. Its CLI and server extras are
      // not installed here, so deps stays off and only the runtime is loaded.
      await pyodide.runPythonAsync(`
import micropip
await micropip.install("pyrpc-core==${PYRPC_VERSION}", deps=False)
`);
      pyodide.runPython(BOOT);
      return pyodide;
    })();
    pyodidePromise.catch(() => {
      pyodidePromise = null;
    });
  }
  return pyodidePromise;
}

function errorMessage(error) {
  const message = error instanceof Error ? error.message : String(error);
  const trimmed = message.trim();
  return trimmed || "Python execution failed";
}

async function loadModule(pyodide, code) {
  const source = JSON.stringify(code);
  return pyodide.runPythonAsync(`pyrpc_playground_load(${source})`);
}

async function callProcedure(pyodide, method, params) {
  const methodLiteral = JSON.stringify(method);
  const paramsLiteral = JSON.stringify(JSON.stringify(params));
  return pyodide.runPythonAsync(
    `await pyrpc_playground_call(${methodLiteral}, ${paramsLiteral})`,
  );
}

self.onmessage = async (event) => {
  const message = event.data;
  if (!message || typeof message.id !== "number") return;

  try {
    const pyodide = await getPyodide();
    if (message.type === "load") {
      const procedures = await loadModule(pyodide, String(message.code ?? ""));
      self.postMessage({ id: message.id, ok: true, procedures });
      return;
    }
    if (message.type === "call") {
      const response = await callProcedure(
        pyodide,
        String(message.method ?? ""),
        message.params ?? [],
      );
      self.postMessage({ id: message.id, ok: true, response });
      return;
    }
  } catch (error) {
    self.postMessage({ id: message.id, ok: false, error: errorMessage(error) });
  }
};
