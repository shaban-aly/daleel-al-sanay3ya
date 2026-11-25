import type { CSSProperties } from "react";
import {
  Wrench,
  Zap,
  Hammer,
  Paintbrush,
  Fan,
  Cpu,
  Car,
  Sparkles,
  Flame,
  Shield,
  Tv,
  Layers,
  Scissors,
  Truck,
  Droplet,
  Key,
} from "lucide-react";
import { getCategoryIconKey } from "../utils";

export interface CategoryIconProps {
  icon?: string | null;
  slug?: string;
  name?: string;
  className?: string;
  strokeWidth?: number;
  style?: CSSProperties;
}

/**
 * مكون ثابت لعرض أيقونة المهنة دون إنشاء مكون ديناميكي أثناء الريندر
 */
export function CategoryIcon({
  icon,
  slug,
  name,
  className,
  strokeWidth = 2,
  style,
}: CategoryIconProps) {
  const iconKey = getCategoryIconKey(icon, slug, name);

  switch (iconKey) {
    case "droplet":
      return <Droplet className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "hammer":
      return <Hammer className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "paintbrush":
      return <Paintbrush className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "fan":
      return <Fan className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "cpu":
      return <Cpu className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "car":
      return <Car className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "flame":
      return <Flame className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "key":
      return <Key className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "tv":
      return <Tv className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "scissors":
      return <Scissors className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "truck":
      return <Truck className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    case "shield":
      return <Shield className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
    default:
      return <Wrench className={className} strokeWidth={strokeWidth} style={style} aria-hidden="true" />;
  }
}
