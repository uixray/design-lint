/**
 * Delta E CIE76 color distance: sRGB → Linear → XYZ (D65) → Lab → Euclidean distance.
 * All inputs are 0-1 range (Figma's native format).
 */

// sRGB → Linear
function linearize(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// Linear RGB → XYZ (D65 illuminant)
function rgbToXyz(r: number, g: number, b: number): [number, number, number] {
  const lr = linearize(r);
  const lg = linearize(g);
  const lb = linearize(b);
  return [
    lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375,
    lr * 0.2126729 + lg * 0.7151522 + lb * 0.0721750,
    lr * 0.0193339 + lg * 0.1191920 + lb * 0.9503041,
  ];
}

// XYZ → Lab (D65 reference white)
const D65_X = 0.95047;
const D65_Y = 1.00000;
const D65_Z = 1.08883;

function labF(t: number): number {
  const delta = 6 / 29;
  return t > delta * delta * delta
    ? Math.cbrt(t)
    : t / (3 * delta * delta) + 4 / 29;
}

function xyzToLab(x: number, y: number, z: number): [number, number, number] {
  const fx = labF(x / D65_X);
  const fy = labF(y / D65_Y);
  const fz = labF(z / D65_Z);
  return [
    116 * fy - 16,
    500 * (fx - fy),
    200 * (fy - fz),
  ];
}

/**
 * Compute Delta E (CIE76) between two colors.
 * @param r1,g1,b1 - First color in 0-1 range
 * @param r2,g2,b2 - Second color in 0-1 range
 * @returns Euclidean distance in Lab space (lower = more similar)
 */
export function deltaE(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number,
): number {
  const [x1, y1, z1] = rgbToXyz(r1, g1, b1);
  const [x2, y2, z2] = rgbToXyz(r2, g2, b2);
  const [L1, a1, b1Lab] = xyzToLab(x1, y1, z1);
  const [L2, a2, b2Lab] = xyzToLab(x2, y2, z2);
  return Math.sqrt(
    (L1 - L2) ** 2 + (a1 - a2) ** 2 + (b1Lab - b2Lab) ** 2,
  );
}

/**
 * Convert 0-1 RGB to hex string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => Math.round(c * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Parse hex string to 0-1 RGB.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.substring(0, 2), 16) / 255,
    g: parseInt(clean.substring(2, 4), 16) / 255,
    b: parseInt(clean.substring(4, 6), 16) / 255,
  };
}

/**
 * Classify Delta E distance into human-readable label.
 */
export function classifyDeltaE(de: number): string {
  if (de <= 0.5) return 'Identical';
  if (de <= 3) return 'Very close';
  if (de <= 5) return 'Similar';
  return 'Different';
}
