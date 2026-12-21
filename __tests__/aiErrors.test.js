import { getAiErrorMessage } from '../src/utils/aiErrors';

describe('KTS Assistant errors', () => {
  it.each([
    { response: { status: 401, data: { message: 'Groq API key invalid: gsk_test' } } },
    { message: 'Groq backend request failed' },
    { message: 'KTS Assistant Groq raw upstream exception' },
  ])('does not display raw provider details', error => {
    const text = getAiErrorMessage(error);
    expect(text).toContain('KTS Assistant');
    expect(text).not.toMatch(/groq|gsk_|api key|exception/i);
  });
  it('provides a retry message for rate limiting', () => {
    expect(getAiErrorMessage({ response: { status: 429 } })).toContain('busy');
  });
  it('preserves a previously sanitized error on rendering', () => {
    const text = getAiErrorMessage({ code: 'ETIMEDOUT' });
    expect(getAiErrorMessage({ message: text })).toBe(text);
  });
});
