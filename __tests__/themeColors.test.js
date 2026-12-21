import {
  lightColor,
  mapThemeStyle,
  LIGHT_THEME,
} from '../src/theme/themeColors';

describe('light theme colors and style compatibility', () => {
  it('keeps navigation render elements intact', () => {
    const element = {
      $$typeof: Symbol.for('react.element'),
      type: 'Icon',
      props: { color: '#FFFFFF' },
    };
    const options = mapThemeStyle({ headerRight: () => element }, 'light');
    expect(options.headerRight()).toBe(element);
  });
  it('preserves every dark-mode style unchanged', () => {
    const style = { backgroundColor: '#0B0D10', color: '#F0F2F4', padding: 18 };
    expect(mapThemeStyle(style, 'dark')).toBe(style);
  });
  it('converts backgrounds, text, borders and brand fills by purpose', () => {
    expect(lightColor('#0B0D10', 'background')).toBe(LIGHT_THEME.background);
    expect(lightColor('#15191D', 'background')).toBe(LIGHT_THEME.card);
    expect(lightColor('#F0F2F4')).toBe(LIGHT_THEME.text);
    expect(lightColor('#283038', 'border')).toBe(LIGHT_THEME.border);
    expect(lightColor('#D8B459', 'background')).toBe('#FCD535');
    expect(lightColor('#D8B459')).toBe('#806000');
  });
  it('preserves sizing, transforms, opacity and native animated values', () => {
    class AnimatedValue {}
    const animated = new AnimatedValue();
    const result = mapThemeStyle(
      [
        {
          backgroundColor: '#15191D',
          padding: 18,
          opacity: 0.7,
          transform: [{ scale: animated }, { translateY: 16 }],
        },
      ],
      'light',
    );
    expect(result[0]).toMatchObject({
      padding: 18,
      opacity: 0.7,
      backgroundColor: '#FFFFFF',
    });
    expect(result[0].transform[0].scale).toBe(animated);
    expect(result[0].transform[1].translateY).toBe(16);
  });
  it('keeps modal backdrops dark while adapting faint highlights', () => {
    expect(lightColor('rgba(0,0,0,0.72)', 'background')).toBe(
      'rgba(0,0,0,0.72)',
    );
    expect(lightColor('rgba(255,255,255,0.08)', 'background')).toBe(
      'rgba(24,26,32,0.05)',
    );
  });
  it('supports registered stylesheet IDs and state-dependent styles', () => {
    expect(
      mapThemeStyle(7, 'light', () => ({ color: '#FFFFFF', fontSize: 14 })),
    ).toEqual({ color: LIGHT_THEME.text, fontSize: 14 });
    const style = mapThemeStyle(
      ({ pressed }) => ({ opacity: pressed ? 0.5 : 1, color: '#FFFFFF' }),
      'light',
    );
    expect(style({ pressed: true })).toEqual({
      opacity: 0.5,
      color: LIGHT_THEME.text,
    });
  });
});
