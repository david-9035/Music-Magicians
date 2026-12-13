// Avatar customisation options. Each option is a key the Avatar component renders.

export const AVATAR_STYLES = [
  { key: 'purple', from: '#A78BFA', to: '#8B5CF6' },
  { key: 'blue', from: '#60A5FA', to: '#3B82F6' },
  { key: 'green', from: '#4ADE80', to: '#22C55E' },
  { key: 'pink', from: '#FB7185', to: '#FF4F81' },
  { key: 'yellow', from: '#FDE047', to: '#FACC15' },
  { key: 'navy', from: '#3B4A6B', to: '#172033' },
];

export const AVATAR_HAIR = [
  { key: 'wavy', label: 'Wavy' },
  { key: 'spiky', label: 'Spiky' },
  { key: 'buns', label: 'Buns' },
  { key: 'buzz', label: 'Buzz' },
  { key: 'curly', label: 'Curly' },
  { key: 'none', label: 'Bald' },
];

export const AVATAR_FACES = [
  { key: 'happy', label: 'Happy' },
  { key: 'cool', label: 'Cool' },
  { key: 'wink', label: 'Wink' },
  { key: 'star', label: 'Starry' },
];

export const AVATAR_ACCESSORIES = [
  { key: 'none', label: 'None' },
  { key: 'glasses', label: 'Glasses' },
  { key: 'headphones', label: 'Headphones' },
  { key: 'crown', label: 'Crown' },
  { key: 'bow', label: 'Bow' },
];

export const DEFAULT_AVATAR = { style: 'purple', hair: 'wavy', face: 'happy', accessory: 'none' };

export function styleGradient(key) {
  const s = AVATAR_STYLES.find((x) => x.key === key) || AVATAR_STYLES[0];
  return { from: s.from, to: s.to };
}