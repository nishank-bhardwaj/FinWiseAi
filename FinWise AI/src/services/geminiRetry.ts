const MAX_503_RETRIES = 2;
const RETRY_DELAY_BASE_MS = 1000;

const GEMINI_UNAVAILABLE_MESSAGE =
  'Gemini is temporarily experiencing high demand. Please try again in a few moments.';

function isServiceUnavailable(error: unknown): boolean {
  if (typeof error === 'object' && error !== null) {
    if ('status' in error && error.status === 503) return true;
    if ('statusCode' in error && error.statusCode === 503) return true;
  }

  if (error instanceof Error) {
    return /\b503\b/.test(error.message) && /\bUNAVAILABLE\b/i.test(error.message);
  }

  return false;
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function generateContentWithFallback<T>(
  primaryModel: string,
  fallbackModel: string,
  generate: (model: string) => Promise<T>,
  wait: (milliseconds: number) => Promise<void> = sleep
): Promise<T> {
  for (let retry = 0; retry <= MAX_503_RETRIES; retry += 1) {
    try {
      return await generate(primaryModel);
    } catch (error) {
      if (!isServiceUnavailable(error)) throw error;
      if (retry < MAX_503_RETRIES) {
        await wait(RETRY_DELAY_BASE_MS * 2 ** retry);
      }
    }
  }

  try {
    return await generate(fallbackModel);
  } catch (error) {
    if (!isServiceUnavailable(error)) throw error;
    throw new Error(GEMINI_UNAVAILABLE_MESSAGE);
  }
}
