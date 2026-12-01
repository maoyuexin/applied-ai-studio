import {
  Building2,
  Droplets,
  Factory,
  Film,
  GraduationCap,
  HardHat,
  HeartPulse,
  Landmark,
  Satellite,
  ShieldAlert,
  ShoppingBag,
  SprayCan,
  Sprout,
  Tractor,
  Waves,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  "building-2": Building2,
  droplets: Droplets,
  clapperboard: Film,
  factory: Factory,
  film: Film,
  "graduation-cap": GraduationCap,
  "hard-hat": HardHat,
  "heart-pulse": HeartPulse,
  landmark: Landmark,
  satellite: Satellite,
  "shield-alert": ShieldAlert,
  "shopping-bag": ShoppingBag,
  "spray-can": SprayCan,
  sprout: Sprout,
  tractor: Tractor,
  waves: Waves,
};

export default function IndustryIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = iconMap[name] ?? Building2;
  return <Icon size={size} aria-hidden="true" />;
}