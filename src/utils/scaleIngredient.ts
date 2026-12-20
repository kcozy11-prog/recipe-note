import type { Multiplier } from '../types/recipe';

export interface ScaledSegment {
  text: string;
  scaled: boolean;
}

const UNICODE_FRACTIONS: Record<string, string> = {
  '½': '1/2',
  '⅓': '1/3',
  '⅔': '2/3',
  '¼': '1/4',
  '¾': '3/4',
  '⅕': '1/5',
  '⅖': '2/5',
  '⅗': '3/5',
  '⅘': '4/5',
  '⅙': '1/6',
  '⅚': '5/6',
  '⅛': '1/8',
  '⅜': '3/8',
  '⅝': '5/8',
  '⅞': '7/8',
};

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function formatAsFraction(value: number): string | null {
  const whole = Math.floor(value + 1e-9);
  const remainder = value - whole;

  if (remainder < 1e-4) {
    return String(whole);
  }

  const denominators = [2, 3, 4, 6, 8, 12];
  for (const den of denominators) {
    const num = Math.round(remainder * den);
    if (num > 0 && num < den && Math.abs(remainder - num / den) < 0.005) {
      const divisor = gcd(num, den);
      const simplifiedNum = num / divisor;
      const simplifiedDen = den / divisor;
      const fracStr = `${simplifiedNum}/${simplifiedDen}`;
      return whole > 0 ? `${whole} ${fracStr}` : fracStr;
    }
  }

  return null;
}

function formatDecimal(value: number): string {
  const roundedInt = Math.round(value);
  if (Math.abs(value - roundedInt) < 1e-4) {
    return String(roundedInt);
  }
  const fixed = Number(value.toFixed(2));
  return String(fixed);
}

function formatScaledValue(value: number, preferFraction: boolean): string {
  if (preferFraction) {
    const frac = formatAsFraction(value);
    if (frac !== null) {
      return frac;
    }
  }
  return formatDecimal(value);
}

function parseNumericToken(token: string): { value: number; isFraction: boolean } | null {
  const trimmed = token.trim();

  // Mixed fraction e.g. "1 1/2"
  const mixedMatch = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den !== 0) {
      return { value: whole + num / den, isFraction: true };
    }
  }

  // Simple fraction e.g. "1/3"
  const fracMatch = trimmed.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den !== 0) {
      return { value: num / den, isFraction: true };
    }
  }

  // Decimal or integer e.g. "1.5" or "85"
  const numVal = Number(trimmed);
  if (!Number.isNaN(numVal)) {
    return { value: numVal, isFraction: false };
  }

  return null;
}

function normalizeUnicodeFractions(input: string): string {
  return input.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (ch) => UNICODE_FRACTIONS[ch] ?? ch);
}

// Matches mixed fractions ("1 1/2"), simple fractions ("1/3"), decimals ("1.5"), or integers ("85")
const QUANTITY_REGEX = /\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?/g;

export function scaleIngredientSegments(line: string, multiplier: Multiplier): ScaledSegment[] {
  if (multiplier === 1) {
    return [{ text: line, scaled: false }];
  }

  const normalized = normalizeUnicodeFractions(line);
  const segments: ScaledSegment[] = [];
  let lastIndex = 0;

  QUANTITY_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = QUANTITY_REGEX.exec(normalized)) !== null) {
    const rawToken = match[0];
    const startIndex = match.index;

    if (startIndex > lastIndex) {
      segments.push({
        text: normalized.slice(lastIndex, startIndex),
        scaled: false,
      });
    }

    const parsed = parseNumericToken(rawToken);
    if (parsed && parsed.value > 0) {
      const scaledVal = parsed.value * multiplier;
      segments.push({
        text: formatScaledValue(scaledVal, parsed.isFraction),
        scaled: true,
      });
    } else {
      segments.push({
        text: rawToken,
        scaled: false,
      });
    }

    lastIndex = startIndex + rawToken.length;
  }

  if (lastIndex < normalized.length) {
    segments.push({
      text: normalized.slice(lastIndex),
      scaled: false,
    });
  }

  return segments.length > 0 ? segments : [{ text: line, scaled: false }];
}

export function scaleIngredientText(line: string, multiplier: Multiplier): string {
  return scaleIngredientSegments(line, multiplier)
    .map((s) => s.text)
    .join('');
}
