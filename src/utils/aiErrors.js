export const getAiErrorMessage = (error) => {
  const safeMessages = [
    'KTS Assistant is busy right now. Please try again shortly.',
    'KTS Assistant is unavailable for this account. Please contact KTS Support.',
    'KTS Assistant took too long to respond. Please try again.',
    'Unable to connect to KTS Assistant. Check your internet connection and try again.',
    'KTS Assistant is temporarily unavailable. Please try again shortly.',
  ];
  if (safeMessages.includes(error?.message)) return error.message;
  const status = error?.response?.status;
  if (status === 429) return 'KTS Assistant is busy right now. Please try again shortly.';
  if (status === 403) return 'KTS Assistant is unavailable for this account. Please contact KTS Support.';
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return 'KTS Assistant took too long to respond. Please try again.';
  if (!error?.response && /network|offline|connection/i.test(error?.message || '')) return 'Unable to connect to KTS Assistant. Check your internet connection and try again.';
  return 'KTS Assistant is temporarily unavailable. Please try again shortly.';
};
