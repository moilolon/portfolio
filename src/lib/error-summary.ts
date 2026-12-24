import 'server-only';

// What the logs may say of an error. Its message and its details can quote what a visitor wrote
// (Postgres repeats the whole row it refuses), so they are never logged, nor is the error itself.

export interface ErrorSummary {
  // The class of the error, or the name the service gives it: 'TypeError', 'validation_error'
  name?: string;
  // The code of Postgres, of Supabase or of the network: '23514', 'PGRST116', 'ECONNRESET'
  code?: string;
  // The HTTP status. 0 when Supabase did not answer.
  status?: number;
}

// An identifier: one short word, so neither an email address nor a sentence fits
const IDENTIFIER = /^\w{1,40}$/;

const identifier = (value: unknown) =>
  (typeof value === 'string' && IDENTIFIER.test(value) ? value : undefined);

const fieldsOf = (value: unknown): Record<string, unknown> =>
  (typeof value === 'object' && value !== null ? value as Record<string, unknown> : {});

// The status is given when the client of the service keeps it out of the error
export function summarizeError(error: unknown, status?: number): ErrorSummary {
  const fields = fieldsOf(error);
  const summary = {
    name: identifier(fields.name),
    // fetch leaves the code of the network in the cause of its error
    code: identifier(fields.code) ?? identifier(fieldsOf(fields.cause).code),
    status: [status, fields.statusCode, fields.status].find((value) => typeof value === 'number'),
  };
  // Without the empty ones, which would only make the line longer
  return Object.fromEntries(Object.entries(summary).filter(([, value]) => value !== undefined));
}
