export const LIGHT_THEME = {
  background: '#F7F8FA',
  card: '#FFFFFF',
  surface: '#F0F2F5',
  border: '#E1E5EB',
  text: '#181A20',
  textMuted: '#667280',
  primary: '#FCD535',
  primaryText: '#806000',
  success: '#087D58',
  error: '#CC304D',
};
const rgb = (value) => {
  if (typeof value !== 'string') return null;
  const hex = value.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4)
      h = h
        .split('')
        .map((c) => c + c)
        .join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    ];
  }
  const rgba = value.match(
    /^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)$/i,
  );
  return rgba
    ? [+rgba[1], +rgba[2], +rgba[3], rgba[4] == null ? 1 : +rgba[4]]
    : null;
};
export const lightColor = (value, role = 'text') => {
  if (value === 'white') value = '#FFFFFF';
  if (value === 'black') value = '#000000';
  const parsed = rgb(value);
  if (!parsed) return value;
  const [r, g, b, a] = parsed,
    max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const background = role === 'background',
    border = role === 'border';
  if (role === 'shadow') return '#18202A';
  // Backdrops remain dark and translucent; they must still dim the page beneath.
  if (a < 1 && background && max < 45 && a >= 0.35) return value;
  const yellow = r > 95 && g > 65 && r >= g && g > b * 1.2 && r - b > 30;
  if (yellow)
    return a < 1
      ? 'rgba(240,185,11,0.12)'
      : border
        ? '#E4C665'
        : background
          ? LIGHT_THEME.primary
          : LIGHT_THEME.primaryText;
  const neutral = max - min < 65 || (b >= r && max - min < 90);
  if (neutral) {
    if (a < 1)
      return background
        ? 'rgba(24,26,32,0.05)'
        : border
          ? 'rgba(24,26,32,0.12)'
          : LIGHT_THEME.textMuted;
    if (border) return LIGHT_THEME.border;
    if (background)
      return max < 25
        ? LIGHT_THEME.background
        : max > 200
          ? LIGHT_THEME.card
          : max < 45
            ? LIGHT_THEME.card
            : LIGHT_THEME.surface;
    if (max < 65 || min > 165) return LIGHT_THEME.text;
    return LIGHT_THEME.textMuted;
  }
  if (!background && !border && a === 1) {
    if (g > r * 1.12 && g > b * 1.08) return LIGHT_THEME.success;
    if (r > g * 1.25 && r > b * 1.08) return LIGHT_THEME.error;
    if (b > r * 1.15) return '#226CB0';
  }
  return value;
};
const lightStyleCache = new WeakMap();
export const mapThemeStyle = (value, mode, flatten = (v) => v) => {
  if (mode !== 'light' || value == null) return value;
  if (typeof value === 'number') {
    const resolved = flatten(value);
    return resolved === value ? value : mapThemeStyle(resolved, mode, flatten);
  }
  if (Array.isArray(value))
    return value.map((item) => mapThemeStyle(item, mode, flatten));
  if (typeof value === 'function')
    return (...args) => mapThemeStyle(value(...args), mode, flatten);
  if (
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return value;
  if (value.$$typeof) return value;
  const cached = lightStyleCache.get(value);
  if (cached) return cached;
  const result = {};
  Object.entries(value).forEach(([key, item]) => {
    if (/color$/i.test(key))
      result[key] = lightColor(
        item,
        /background|underlay/i.test(key)
          ? 'background'
          : /border/i.test(key)
            ? 'border'
            : /shadow/i.test(key)
              ? 'shadow'
              : 'text',
      );
    else
      result[key] =
        item != null && (typeof item === 'object' || typeof item === 'function')
          ? mapThemeStyle(item, mode, flatten)
          : item;
  });
  lightStyleCache.set(value, result);
  return result;
};
