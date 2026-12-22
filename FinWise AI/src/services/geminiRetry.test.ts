import { deepEqual, equal, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { generateContentWithFallback } from './geminiRetry.ts';

function unavailableError(): Error & { status: number } {
  return Object.assign(new Error('503 UNAVAILABLE'), { status: 503 });
}

test('retries 503s with exponential delays, then uses the fallback model', async () => {
  const calls: string[] = [];
  const delays: number[] = [];

  const result = await generateContentWithFallback(
    'primary-model',
    'fallback-model',
    async (model) => {
      calls.push(model);
      if (model === 'primary-model') throw unavailableError();
      return 'generated';
    },
    async (milliseconds) => {
      delays.push(milliseconds);
    }
  );

  equal(result, 'generated');
  deepEqual(calls, ['primary-model', 'primary-model', 'primary-model', 'fallback-model']);
  deepEqual(delays, [1000, 2000]);
});

test('returns a readable error when the fallback model is also unavailable', async () => {
  const calls: string[] = [];
  const delays: number[] = [];

  await rejects(
    generateContentWithFallback(
      'primary-model',
      'fallback-model',
      async (model) => {
        calls.push(model);
        if (model === 'primary-model') {
          throw new Error('{"code":503,"status":"UNAVAILABLE"}');
        }
        throw unavailableError();
      },
      async (milliseconds) => {
        delays.push(milliseconds);
      }
    ),
    { message: 'Gemini is temporarily experiencing high demand. Please try again in a few moments.' }
  );

  deepEqual(calls, ['primary-model', 'primary-model', 'primary-model', 'fallback-model']);
  deepEqual(delays, [1000, 2000]);
});

test('does not retry non-503 errors', async () => {
  const calls: string[] = [];
  const failure = new Error('invalid request');

  await rejects(
    generateContentWithFallback('primary-model', 'fallback-model', async (model) => {
      calls.push(model);
      throw failure;
    }),
    failure
  );

  deepEqual(calls, ['primary-model']);
});
