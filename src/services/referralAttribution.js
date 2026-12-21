import { NativeModules, Platform } from 'react-native';
import { storage } from '../utils/storage';
import { parseInstallReferrer } from '../utils/referralCode';

export {
  normalizeReferralCode,
  parseInstallReferrer,
} from '../utils/referralCode';

export const captureInstallReferral = async () => {
  let existing = null;
  try {
    existing = await storage.getPendingReferralCode();
    if (existing) {
      await storage.setInstallReferralCaptured();
      return existing;
    }
    if (
      Platform.OS !== 'android' ||
      !NativeModules.InstallReferrer ||
      (await storage.hasCapturedInstallReferral())
    )
      return null;
    const raw = await NativeModules.InstallReferrer.getInstallReferrer();
    // null means the Play service could not answer: retry on a later launch.
    if (raw == null) return null;
    const code = parseInstallReferrer(raw);
    if (code) {
      await storage.setPendingReferralCode(code);
    }
    await storage.setInstallReferralCaptured();
    return code;
  } catch (_) {
    return existing;
  }
};
