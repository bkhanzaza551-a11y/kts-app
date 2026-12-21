import { normalizeReferralCode, parseInstallReferrer } from '../src/utils/referralCode';

describe('referral attribution', () => {
  test('normalizes manually entered referral codes', () => {
    expect(normalizeReferralCode('  kts-agent-001 ')).toBe('KTS-AGENT-001');
  });

  test('extracts the Play Install Referrer code', () => {
    expect(parseInstallReferrer('utm_source=partner&referral_code=KTS-AGENT-001'))
      .toBe('KTS-AGENT-001');
  });

  test('decodes encoded codes and ignores unrelated referrers', () => {
    expect(parseInstallReferrer('referral_code=KTS%2DAHMED%2D123')).toBe('KTS-AHMED-123');
    expect(parseInstallReferrer('utm_source=google')).toBeNull();
    expect(parseInstallReferrer(null)).toBeNull();
  });
});
