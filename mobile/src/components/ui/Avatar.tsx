import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { View } from 'react-native';
import { T } from './Text';

type Face = { bg: string; skin: string; hair: string; shirt: string; style: 'bob' | 'crop' | 'bun' | 'sweep' | 'beanie' | 'afro' | 'braids'; glasses?: boolean; beard?: boolean };

// Original illustrated portraits for the seeded demo people.
const FACES: Record<string, Face> = {
  me: { bg: '#D9CFF7', skin: '#D9A07A', hair: '#3A2418', shirt: '#F4F1EA', style: 'sweep', beard: true },
  rachel: { bg: '#FFD7A8', skin: '#A9714F', hair: '#1E120C', shirt: '#2F2A3A', style: 'bob' },
  musa: { bg: '#FCEBA6', skin: '#8D5A3B', hair: '#140D09', shirt: '#3C4A5C', style: 'crop', beard: true },
  jenna: { bg: '#C9F1CD', skin: '#B9805C', hair: '#2A1710', shirt: '#2E6B52', style: 'bun' },
  chris: { bg: '#D3CCF8', skin: '#9C6644', hair: '#1B100A', shirt: '#343434', style: 'sweep', glasses: true },
  katie: { bg: '#DCCBF5', skin: '#7A4A30', hair: '#120B08', shirt: '#6A4C93', style: 'beanie' },
  tunde: { bg: '#FFD7A8', skin: '#80502F', hair: '#140D09', shirt: '#B5523B', style: 'afro', glasses: true },
  amara: { bg: '#FBD0D9', skin: '#A86B48', hair: '#1E120C', shirt: '#24506E', style: 'braids' },
};

function Hair({ face }: { face: Face }) {
  const fill = face.hair;
  switch (face.style) {
    case 'bob': return <Path d="M25 66V46C25 27 36 18 50 18s25 9 25 28v20H66V42c-8 0-24-4-30-10l-2 34Z" fill={fill} />;
    case 'crop': return <Path d="M29 43c0-16 9-23 21-23s21 7 21 23c-5-9-10-11-21-11s-16 2-21 11Z" fill={fill} />;
    case 'bun': return <G><Circle cx="50" cy="17" r="10" fill={fill} /><Path d="M28 50c-2-20 9-29 22-29s24 9 22 29c-4-12-9-17-22-17S32 38 28 50Z" fill={fill} /></G>;
    case 'sweep': return <Path d="M28 46c-3-18 8-29 24-28 14 0 23 10 20 28-3-10-6-13-9-15-9 6-22 7-30 5-3 2-4 6-5 10Z" fill={fill} />;
    case 'afro': return <Path d="M27 48c-9-4-9-16-2-20-1-9 9-14 15-10 5-7 17-7 21 0 8-3 17 3 14 11 7 4 6 16-2 19-2-12-9-17-23-17s-21 5-23 17Z" fill={fill} />;
    case 'braids': return <G><Path d="M26 50c-1-21 10-31 24-31s25 10 24 31c-6-11-12-18-24-18S32 39 26 50Z" fill={fill} /><Rect x="21" y="42" width="9" height="36" rx="4.5" fill={fill} /><Rect x="70" y="42" width="9" height="36" rx="4.5" fill={fill} /></G>;
    case 'beanie': return <G><Path d="M28 40c0-15 10-23 22-23s22 8 22 23Z" fill="#8E6BBF" /><Rect x="26" y="34" width="48" height="10" rx="5" fill="#7A58AB" /></G>;
  }
}

export function Avatar({ seed, name, size = 44 }: { seed?: string | null; name: string; size?: number }) {
  const face = seed ? FACES[seed] : undefined;
  if (!face) {
    const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    return <View className="items-center justify-center rounded-full bg-chip" style={{ width: size, height: size }}><T style={{ fontSize: size * 0.34 }}>{initials}</T></View>;
  }
  return (
    <View accessibilityLabel={name} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect width="100" height="100" fill={face.bg} />
        <Path d="M16 100c2-20 16-28 34-28s32 8 34 28Z" fill={face.shirt} />
        <Rect x="43" y="60" width="14" height="16" rx="6" fill={face.skin} />
        <Circle cx="30" cy="48" r="5" fill={face.skin} /><Circle cx="70" cy="48" r="5" fill={face.skin} />
        <Rect x="30" y="24" width="40" height="46" rx="20" fill={face.skin} />
        {face.beard && <Path d="M31 50c1 16 9 22 19 22s18-6 19-22c-5 9-11 6-19 6s-14 3-19-6Z" fill={face.hair} />}
        <Hair face={face} />
        <Circle cx="42" cy="47" r="2.6" fill="#1B120E" /><Circle cx="58" cy="47" r="2.6" fill="#1B120E" />
        <Path d="M43 60q7 5 14 0" stroke={face.beard ? '#F1D5C3' : '#4A2618'} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {face.glasses && <G stroke="#1F1F1F" strokeWidth="2" fill="none"><Circle cx="41" cy="47" r="8" /><Circle cx="59" cy="47" r="8" /><Path d="M49 46h2" /></G>}
      </Svg>
    </View>
  );
}
