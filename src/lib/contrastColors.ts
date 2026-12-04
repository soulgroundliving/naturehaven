export function parseColor(value: string): { rgb: number[]; alpha: number } | null {
  const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map(x => x + x).join('') : hex[1];
    return { rgb: [0, 2, 4].map(i => parseInt(digits.slice(i, i + 2), 16)), alpha: 1 };
  }
  const rgba = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (!rgba) return null;
  const rgb = rgba.slice(1, 4).map(Number);
  const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
  if (rgb.some(x => x < 0 || x > 255) || !Number.isFinite(alpha) || alpha < 0 || alpha > 1) return null;
  return { rgb, alpha };
}
