/**
 * Abstract colour-pebble avatars — gradient circles that replace the old emoji
 * avatar (no emoji anywhere). The selected pebble's key is persisted in the
 * existing `avatarEmoji` store field (repurposed to hold a pebble key, e.g.
 * "mint"), so no new store field is introduced. Both the profile-edit picker
 * and the ProfileHeader avatar resolve their gradient from here.
 */
export type AvatarPebble = {
  key: string;
  label: string;
  colors: [string, string];
};

export const AVATAR_PEBBLES: AvatarPebble[] = [
  { key: 'mint', label: 'Mint', colors: ['#CFE9DD', '#89CCB9'] },
  { key: 'apricot', label: 'Apricot', colors: ['#F8E0C4', '#F2CC8F'] },
  { key: 'coral', label: 'Coral', colors: ['#F6D0C2', '#E07A5F'] },
  { key: 'purple', label: 'Purple', colors: ['#E7D2DB', '#C691A5'] },
  { key: 'sage', label: 'Sage', colors: ['#CFE0DC', '#89A8A0'] },
];

export const DEFAULT_PEBBLE = AVATAR_PEBBLES[0];

/** Resolve a stored key to a pebble; falls back to the default (mint). */
export function resolvePebble(key?: string | null): AvatarPebble {
  return AVATAR_PEBBLES.find((p) => p.key === key) ?? DEFAULT_PEBBLE;
}
