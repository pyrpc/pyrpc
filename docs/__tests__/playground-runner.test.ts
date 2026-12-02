import { describe, it, expect } from 'vitest';
import {
  planCalls,
  runPlayground,
  sampleFromSchema,
  type ProcedureMap,
} from '@/lib/playground/runner';

const schema: ProcedureMap = {
  get_user: {
    name: 'get_user',
    return_type: 'User',
    parameters: [
      { name: 'id', type: '<class \'int\'>', required: true, schema: { type: 'integer' } },
      { name: 'verbose', type: '<class \'bool\'>', required: false, schema: { type: 'boolean' } },
    ],
  },
  list_posts: {
    name: 'list_posts',
    return_type: 'list[Post]',
    parameters: [
      { name: 'tags', type: 'list[str]', required: true, schema: { type: 'array', items: { type: 'string' } } },
    ],
  },
};

describe('sampleFromSchema', () => {
  it('uses the declared default before the type fallback', () => {
    expect(sampleFromSchema({ type: 'integer', default: 7 })).toBe(7);
  });

  it('prefers the first enum member', () => {
    expect(sampleFromSchema({ type: 'string', enum: ['draft', 'live'] })).toBe('draft');
  });

  it('builds one item for arrays', () => {
    expect(sampleFromSchema({ type: 'array', items: { type: 'integer' } })).toEqual([1]);
  });

  it('skips null branches in unions', () => {
    expect(
      sampleFromSchema({ anyOf: [{ type: 'null' }, { type: 'string' }] }),
    ).toBe('pyrpc');
  });
});

describe('planCalls', () => {
  it('calls each procedure with its required parameters only', () => {
    expect(planCalls(schema)).toEqual([
      { method: 'get_user', params: [1] },
      { method: 'list_posts', params: [['pyrpc']] },
    ]);
  });
});

describe('runPlayground', () => {
  it('logs the request and the pyRPC result for every procedure', async () => {
    const calls: Array<[string, unknown[]]> = [];
    const runner = {
      load: async () => schema,
      call: async (method: string, params: unknown[]) => {
        calls.push([method, params]);
        return JSON.stringify({ id: method, result: { method, params } });
      },
    };

    const { logs } = await runPlayground(runner, 'ignored');

    expect(calls).toEqual([
      ['get_user', [1]],
      ['list_posts', [['pyrpc']]],
    ]);
    expect(logs.map((entry) => entry.kind)).toEqual([
      'request',
      'result',
      'request',
      'result',
    ]);
    expect(logs[1].text).toContain('"method": "get_user"');
  });

  it('records a procedure error without aborting the run', async () => {
    const runner = {
      load: async () => schema,
      call: async (method: string) =>
        method === 'get_user'
          ? JSON.stringify({ error: { code: -32602, message: 'Validation failed' } })
          : JSON.stringify({ result: [] }),
    };

    const { logs } = await runPlayground(runner, 'ignored');

    expect(logs[1]).toMatchObject({ kind: 'error', method: 'get_user' });
    expect(logs[1].text).toBe('-32602: Validation failed');
    expect(logs[3]).toMatchObject({ kind: 'result', method: 'list_posts' });
  });

  it('rejects a module that registers no procedures', async () => {
    const runner = { load: async () => ({}), call: async () => '' };

    await expect(runPlayground(runner, 'ignored')).rejects.toThrow(
      'No procedures registered',
    );
  });
});
