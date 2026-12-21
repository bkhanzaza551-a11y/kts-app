export const normalizeReferralCode = (value) => String(value || '').trim().toUpperCase();

export const parseInstallReferrer = (referrer) => {
  if (!referrer) {
    return null;
  }
  const match = String(referrer).match(/(?:^|&)referral_code=([^&]+)/i);
  if (!match) {
    return null;
  }
  try {
    return normalizeReferralCode(decodeURIComponent(match[1].replace(/\+/g, ' ')));
  } catch (_) {
    return normalizeReferralCode(match[1]);
  }
};
