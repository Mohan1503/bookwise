import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'bookwise.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';
const THEME_COLORS = { light: '#faf7f1', dark: '#0d1220' };
const VALID_THEMES = new Set(['light', 'dark', 'system']);

function getStoredTheme() {
  if (typeof window === 'undefined') return 'system';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return VALID_THEMES.has(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

/** 'light' | 'dark' for a stored preference of 'light' | 'dark' | 'system'. */
function resolveTheme(theme) {
  return theme === 'system' ? systemTheme() : theme;
}

function applyTheme(theme) {
  const resolved = resolveTheme(theme);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  document.getElementById('theme-color')?.setAttribute('content', THEME_COLORS[resolved]);
  return resolved;
}

/**
 * Light/dark theme with a saved preference. 'system' follows the OS setting
 * until the reader picks a theme; index.html applies the saved choice before
 * first paint so the page never flashes the wrong colours.
 */
export default function useTheme() {
  const [theme, setThemeState] = useState(getStoredTheme);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return undefined;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme('system');
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, [theme]);

  const setTheme = useCallback((next) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the theme still changes for this tab.
    }
    setThemeState(VALID_THEMES.has(next) ? next : 'system');
  }, []);

  const toggle = useCallback(() => {
    setTheme(resolveTheme(theme) === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  return { theme, resolvedTheme: resolveTheme(theme), setTheme, toggle };
}
