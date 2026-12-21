import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from 'react';
import { storage } from '../utils/storage';
import { useColorScheme } from 'react-native';
const ThemeContext = createContext({
  mode: 'dark',
  preference: 'system',
  ready: true,
  setMode: () => {},
});
export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme();
  const [preference, updateMode] = useState('system');
  const mode =
    preference === 'system'
      ? systemScheme === 'light'
        ? 'light'
        : 'dark'
      : preference;
  const [ready, setReady] = useState(false);
  const changed = useRef(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let mounted = true;
    storage
      .getTheme()
      .then((saved) => {
        if (
          mounted &&
          !changed.current &&
          ['system', 'light', 'dark'].includes(saved)
        )
          updateMode(saved);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);
  const setMode = useCallback((next) => {
    if (!['system', 'light', 'dark'].includes(next)) return;
    changed.current = true;
    updateMode(next);
    writes.current = writes.current
      .catch(() => {})
      .then(() => storage.setTheme(next))
      .catch(() => {});
  }, []);
  const value = useMemo(
    () => ({ mode, preference, ready, setMode }),
    [mode, preference, ready, setMode],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
export const useAppTheme = () => useContext(ThemeContext);

export const ThemeScope = ({ mode, children }) => {
  const theme = useAppTheme();
  const value = useMemo(() => ({ ...theme, mode }), [theme, mode]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
