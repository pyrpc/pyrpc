"use strict";

const fs = require("node:fs");
const path = require("node:path");

let ts;
try {
  ts = require("typescript");
} catch {
  process.stderr.write("TypeScript is required: run npm install at the repository root.\n");
  process.exit(2);
}

const snippets = JSON.parse(fs.readFileSync(0, "utf8"));
let failures = 0;

for (const snippet of snippets) {
  const extension = snippet.language === "tsx" ? ".tsx" : snippet.language === "js" ? ".js" : ".ts";
  const filename = path.basename(snippet.path) + extension;
  const result = ts.transpileModule(snippet.code, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      allowJs: true,
    },
  });
  for (const diagnostic of result.diagnostics || []) {
    if (diagnostic.category !== ts.DiagnosticCategory.Error) continue;
    const position = diagnostic.file && diagnostic.start !== undefined
      ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
      : null;
    const line = snippet.line + (position ? position.line + 1 : 1);
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, " ");
    process.stdout.write(`${snippet.path}:${line}: ${message}\n`);
    failures += 1;
  }
}

process.exit(failures ? 1 : 0);
