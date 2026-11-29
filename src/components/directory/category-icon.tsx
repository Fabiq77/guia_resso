import {
  Briefcase,
  Building2,
  GraduationCap,
  HeartPulse,
  Scale,
  ShoppingBag,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

export function CategoryIcon({
  icon,
  className = 'h-5 w-5',
  style,
}: {
  icon: string | null | undefined;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (icon) {
    case 'heart-pulse':
      return <HeartPulse className={className} style={style} />;
    case 'stethoscope':
      return <Stethoscope className={className} style={style} />;
    case 'scale':
      return <Scale className={className} style={style} />;
    case 'building-2':
      return <Building2 className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'graduation-cap':
      return <GraduationCap className={className} style={style} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} style={style} />;
    default:
      return <Briefcase className={className} style={style} />;
  }
}
