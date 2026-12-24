import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { mock } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';

// Only for the tests: lets Node load the server modules, and answers for the services they call,
// so that a test reads the real requests of the real clients and none of them leaves the machine.
// Import it first, and load the module under test afterwards with `await import()`.

const SRC = new URL('../../', import.meta.url);

// What Next.js resolves by itself and Node does not: the `@/` alias, imports without extension
// and `server-only`, which has nothing to do outside a build
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') {
      return { url: 'data:text/javascript,', format: 'module', shortCircuit: true };
    }
    if (specifier === 'next/server') {
      return nextResolve('next/server.js', context);
    }
    const isOurs = specifier.startsWith('@/')
      || (specifier.startsWith('.') && context.parentURL?.startsWith(SRC.href));
    if (isOurs) {
      const url = specifier.startsWith('@/')
        ? new URL(specifier.slice(2), SRC)
        : new URL(specifier, context.parentURL);
      const source = new URL(`${url.href}.ts`);
      return nextResolve(existsSync(fileURLToPath(source)) ? source.href : url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

// The clients are created when their module loads. Set here, so a real key never gets in.
Object.assign(process.env, {
  SUPABASE_URL: 'https://supabase.test',
  SUPABASE_SECRET_KEY: 'placeholder',
  RESEND_API_KEY: 'placeholder',
  RECAPTCHA_SECRET_KEY: 'placeholder',
  NOTIFICATION_EMAIL: 'owner@example.com',
});
// With it, the client of Resend writes lines of its own
delete process.env.RESEND_DEBUG;

export interface ServiceCall {
  // The method and where it goes, with its query decoded: 'PATCH /rest/v1/…?id=eq.1'
  request: string;
  body: unknown;
}

// What a service answers: a body sent as JSON, or a raw text. An Error stands for a service that
// cannot be reached.
export type ServiceAnswer = { status?: number; body: unknown } | { status?: number; raw: string } | Error;

// Every way a service can fail while quoting what the visitor wrote: refused as Postgres and as
// Resend do, with an answer that is not JSON, and with no answer at all
export function failuresQuoting(quote: string): ServiceAnswer[] {
  return [
    {
      status: 400,
      body: { code: '23514', message: quote, details: `Failing row contains (${quote}).`, hint: quote },
    },
    { status: 422, body: { statusCode: 422, name: 'validation_error', message: quote } },
    // Even in the fields that should hold an identifier
    { status: 422, body: { statusCode: quote, name: quote, code: quote, message: quote } },
    { status: 502, raw: quote },
    { status: 200, raw: quote },
    new TypeError(quote, { cause: Object.assign(new Error(quote), { code: 'ECONNRESET' }) }),
  ];
}

export interface ServiceAnswers {
  verify: ServiceAnswer;
  insert: ServiceAnswer;
  select: ServiceAnswer;
  update: ServiceAnswer;
  // One answer for every email, or one per email in the order they are sent
  email: ServiceAnswer | ServiceAnswer[];
}

const HEALTHY: ServiceAnswers = {
  verify: { body: { success: true, action: 'contact', score: 0.9 } },
  insert: { status: 201, body: { id: 'new-id' } },
  select: { body: [] },
  update: { status: 204, body: null },
  email: { body: { id: 'email-id' } },
};

const DATABASE_OPERATIONS: Record<string, 'insert' | 'select' | 'update'> = {
  POST: 'insert',
  GET: 'select',
  PATCH: 'update',
};

function readBody(body: unknown): unknown {
  if (body instanceof URLSearchParams) {
    return Object.fromEntries(body);
  }
  return typeof body === 'string' ? JSON.parse(body) : null;
}

// Replaces fetch, which every client uses, and returns the calls it receives from then on
export function fakeServices(answers: Partial<ServiceAnswers> = {}): ServiceCall[] {
  const calls: ServiceCall[] = [];
  const all = { ...HEALTHY, ...answers };
  let emails = 0;

  const answerTo = (url: URL, method: string): ServiceAnswer => {
    switch (url.host) {
      case 'www.google.com':
        return all.verify;
      case 'api.resend.com':
        return Array.isArray(all.email) ? all.email[emails++] : all.email;
      case 'supabase.test':
        return all[DATABASE_OPERATIONS[method]];
      default:
        throw new Error(`Unexpected request to ${url.host}`);
    }
  };

  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const method = init?.method ?? 'GET';
    const query = decodeURIComponent(url.search);
    calls.push({ request: `${method} ${url.pathname}${query}`, body: readBody(init?.body) });

    // As the real fetch does: a request whose time is over gets no answer
    init?.signal?.throwIfAborted();

    const answer = answerTo(url, method);
    if (answer instanceof Error) {
      throw answer;
    }
    const text = 'raw' in answer ? answer.raw : answer.body === null ? null : JSON.stringify(answer.body);
    return new Response(text, {
      status: answer.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  return calls;
}

export interface Log {
  // The text that opens the line: 'Supabase error:'
  title: unknown;
  // The whole line, as the console would write it
  line: string;
}

// How Node opens its own warnings, which reach the same console: '(node:1234) Warning: …'
const NODE_WARNING = /^\(node:\d+\) /;

// Silences the console and returns what the site writes to it from then on
export function captureLogs(): Log[] {
  const logs: Log[] = [];
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    mock.method(console, method, (...values: unknown[]) => {
      if (!NODE_WARNING.test(String(values[0]))) {
        logs.push({ title: values[0], line: inspect(values, { depth: Infinity }) });
      }
    });
  }
  return logs;
}
