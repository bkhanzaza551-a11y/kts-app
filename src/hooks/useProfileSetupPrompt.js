import { useEffect, useState } from 'react';
import { storage } from '../utils/storage';

const MAX_PROFILE_PROMPTS = 2;

export const useProfileSetupPrompt = (user, tourReady, tourActive) => {
  const [visible, setVisible] = useState(false);
  const userId = user?.id || user?.email;
  const isProfileCompleted = Boolean(user?.is_profile_completed);
  const hasDemoAccount = Boolean(user?.demo_account_id);
  useEffect(() => {
    let cancelled = false;
    let timer;
    setVisible(false);
    if (!tourReady || tourActive || !userId || isProfileCompleted || hasDemoAccount) return undefined;
    if (!userId) return undefined;

    storage.getProfilePromptCount(userId).then((count) => {
      if (cancelled || count >= MAX_PROFILE_PROMPTS) return;
      // Wait for the tour's native modal to finish dismissing before opening another.
      timer = setTimeout(async () => {
        if (cancelled) return;
        setVisible(true);
        try {
          await storage.incrementProfilePromptCount(userId);
        } catch (_error) {
          // A storage failure must not block profile completion.
        }
      }, 350);
    }).catch(() => {
      // If storage cannot be read, avoid a prompt loop for this render.
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [userId, isProfileCompleted, hasDemoAccount, tourReady, tourActive]);
  return [visible, setVisible];
};
