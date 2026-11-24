import { useMemo } from 'react';
import { encodeQr } from '../utils/qrCode.ts';

interface QrCodeProps {
  value: string;
  label: string;
  size?: number;
}

const QUIET_ZONE = 4;

/**
 * رمز QR حقيقي يُولَّد من القيمة نفسها. الألوان ثابتة (داكن على فاتح) في كل الثيمات
 * لأن قارئات QR تحتاج هذا التباين، فلا تُعكس في الوضع الداكن.
 */
export function QrCode({ value, label, size = 148 }: QrCodeProps) {
  const modules = useMemo(() => encodeQr(value), [value]);
  const n = modules.length;
  const path = useMemo(
    () => modules.flatMap((row, r) => row.map((dark, c) => (dark ? `M${c} ${r}h1v1h-1z` : ''))).join(''),
    [modules],
  );
  const span = n + QUIET_ZONE * 2;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${span} ${span}`}
      shapeRendering="crispEdges"
      className="flex-none rounded-sm"
      style={{ background: '#FFFFFF' }}
    >
      <path d={path} fill="#000000" />
    </svg>
  );
}
