export interface JsonSchema {
  type?: string;
  items?: JsonSchema;
  enum?: unknown[];
  anyOf?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  additionalProperties?: JsonSchema | boolean;
  default?: unknown;
}

export interface ProcedureParameter {
  name: string;
  type: string;
  required: boolean;
  schema?: JsonSchema;
  schema_?: JsonSchema;
  default?: unknown;
}

export interface ProcedureSchema {
  name: string;
  parameters: ProcedureParameter[];
  return_type: string;
  is_async?: boolean;
  kind?: string;
}

export type ProcedureMap = Record<string, ProcedureSchema>;

export interface ProcedureCall {
  method: string;
  params: unknown[];
}

export interface PlaygroundLogEntry {
  kind: "request" | "result" | "error";
  method?: string;
  text: string;
}

export interface PlaygroundRunResult {
  logs: PlaygroundLogEntry[];
}

/** First example value for a parameter, derived from its JSON Schema. */
export function sampleFromSchema(schema: JsonSchema | undefined): unknown {
  if (!schema) return null;
  if (schema.default !== undefined) return schema.default;
  if (schema.enum && schema.enum.length > 0) return schema.enum[0];
  if (schema.anyOf && schema.anyOf.length > 0) {
    const candidates = schema.anyOf.filter(
      (option) => option.type !== "null",
    );
    return sampleFromSchema(candidates[0] ?? schema.anyOf[0]);
  }

  switch (schema.type) {
    case "integer":
      return 1;
    case "number":
      return 1;
    case "boolean":
      return true;
    case "string":
      return "pyrpc";
    case "array":
      return [sampleFromSchema(schema.items)];
    case "object": {
      const properties = schema.properties ?? {};
      return Object.fromEntries(
        Object.entries(properties).map(([key, value]) => [
          key,
          sampleFromSchema(value),
        ]),
      );
    }
    case "null":
      return null;
    default:
      return null;
  }
}

export function sampleParams(procedure: ProcedureSchema): unknown[] {
  return procedure.parameters
    .filter((parameter) => parameter.required)
    .map((parameter) => sampleFromSchema(parameter.schema ?? parameter.schema_));
}

/** One call per procedure, so a run always exercises the whole registry. */
export function planCalls(schema: ProcedureMap): ProcedureCall[] {
  return Object.values(schema).map((procedure) => ({
    method: procedure.name,
    params: sampleParams(procedure),
  }));
}

interface WorkerReply {
  id: number;
  ok: boolean;
  error?: string;
  procedures?: string;
  response?: string;
}

export interface ProcedureExecutor {
  load(code: string): Promise<ProcedureMap>;
  call(method: string, params: unknown[]): Promise<string>;
}

const WORKER_URL = "/pyrpc-playground-worker.mjs";

export class PlaygroundRunner implements ProcedureExecutor {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (reply: WorkerReply) => void; reject: (error: Error) => void }
  >();

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    if (typeof Worker === "undefined") {
      throw new Error("This browser does not support module workers");
    }

    const worker = new Worker(WORKER_URL, { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const reply = event.data;
      if (!reply || typeof reply.id !== "number") return;
      const entry = this.pending.get(reply.id);
      if (!entry) return;
      this.pending.delete(reply.id);
      entry.resolve(reply);
    };
    worker.onerror = () => {
      this.fail(new Error("The Python worker stopped unexpectedly"));
    };
    this.worker = worker;
    return worker;
  }

  private fail(error: Error) {
    for (const entry of this.pending.values()) entry.reject(error);
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }

  private request(
    payload: Record<string, unknown>,
    transfer: Transferable[] = [],
  ): Promise<WorkerReply> {
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise<WorkerReply>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ ...payload, id }, transfer);
    });
  }

  async load(code: string): Promise<ProcedureMap> {
    const reply = await this.request({ type: "load", code });
    if (!reply.ok) throw new Error(reply.error ?? "Python failed to load");
    return JSON.parse(reply.procedures ?? "{}") as ProcedureMap;
  }

  async call(method: string, params: unknown[]): Promise<string> {
    const reply = await this.request({ type: "call", method, params });
    if (!reply.ok) throw new Error(reply.error ?? "Procedure call failed");
    return reply.response ?? "";
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}

export function formatPayload(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** Runs the module's procedures and records what pyRPC sent and returned. */
export async function runPlayground(
  runner: ProcedureExecutor,
  code: string,
): Promise<PlaygroundRunResult> {
  const schema = await runner.load(code);
  const calls = planCalls(schema);
  if (calls.length === 0) {
    throw new Error("No procedures registered. Add an @rpc function and run again.");
  }

  const logs: PlaygroundLogEntry[] = [];
  for (const call of calls) {
    logs.push({
      kind: "request",
      method: call.method,
      text: formatPayload({ method: call.method, params: call.params }),
    });
    const raw = await runner.call(call.method, call.params);
    const response = JSON.parse(raw) as {
      result?: unknown;
      error?: { code: number; message: string };
    };
    if (response.error) {
      logs.push({
        kind: "error",
        method: call.method,
        text: `${response.error.code}: ${response.error.message}`,
      });
      continue;
    }
    logs.push({
      kind: "result",
      method: call.method,
      text: formatPayload(response.result),
    });
  }

  return { logs };
}
