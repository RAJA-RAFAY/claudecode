import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun,
} from 'lucide-react';
import type { WeatherIcon } from '@/lib/weather';

/** Maps a WMO condition to an icon, choosing the night face where it matters. */
export function WeatherGlyph({
  icon, isDay = true, size = 20, className,
}: { icon: WeatherIcon; isDay?: boolean; size?: number; className?: string }) {
  const p = { size, strokeWidth: 1.9, className, 'aria-hidden': true } as const;
  switch (icon) {
    case 'sun': return isDay ? <Sun {...p} /> : <Moon {...p} />;
    case 'sun-cloud': return isDay ? <CloudSun {...p} /> : <Cloud {...p} />;
    case 'fog': return <CloudFog {...p} />;
    case 'drizzle': return <CloudDrizzle {...p} />;
    case 'rain': return <CloudRain {...p} />;
    case 'snow': return <CloudSnow {...p} />;
    case 'storm': return <CloudLightning {...p} />;
    default: return <Cloud {...p} />;
  }
}
