import { CircleDollarSign, Cloud, Film, HeartPulse, House, Laptop, Music, Plane, Receipt, Shield, Target, Tv, Wifi, Zap, type LucideIcon } from 'lucide-react-native';

const ICONS: Record<string, LucideIcon> = { plane: Plane, laptop: Laptop, shield: Shield, target: Target, zap: Zap, wifi: Wifi, house: House, tv: Tv, receipt: Receipt, music: Music, film: Film, cloud: Cloud, heart: HeartPulse };
export const iconFor = (name: string): LucideIcon => ICONS[name] ?? CircleDollarSign;
