import { AVATAR_PRESETS, findAvatarPreset, findAvatarPresetFromUrl } from '../src/constants/avatarPresets';

describe('profile avatar presets', () => {
  test('ships 44 unique selectable avatars', () => {
    expect(AVATAR_PRESETS).toHaveLength(44);
    expect(new Set(AVATAR_PRESETS.map((avatar) => avatar.id)).size).toBe(44);
    expect(AVATAR_PRESETS.every((avatar) => avatar.label && avatar.source)).toBe(true);
  });

  test('resolves saved preset ids and backend URLs', () => {
    expect(findAvatarPreset('robot')?.label).toBe('Robot');
    expect(findAvatarPreset('../robot')).toBeNull();
    expect(findAvatarPresetFromUrl('https://api.example.com/avatars/presets/penguin.png')?.id).toBe('penguin');
    expect(findAvatarPresetFromUrl('https://api.example.com/avatars/custom/unknown.png')).toBeNull();
  });
});
