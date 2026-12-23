import { z } from 'zod';
import { normalizeAmountInput, toWesternDigits } from '@/utils';

export function parseGraceDaysInput(raw: string, max = 365): number | null {
  const cleaned = toWesternDigits(raw).trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const parsed = Number.parseInt(cleaned, 10);
  if (parsed < 1 || parsed > max) return null;
  return parsed;
}

export function parsePositiveAmountInput(raw: string): string | null {
  const normalized = normalizeAmountInput(raw);
  if (!normalized || normalized === '0.00') return null;
  return normalized;
}

export const addCurrencySchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => toWesternDigits(v).toUpperCase())
    .refine((v) => /^[A-Z]{3,10}$/.test(v), { message: 'code' }),
  name: z.string().trim().min(2, { message: 'name' }).max(50, { message: 'name' }),
  unit: z.string().trim().min(1, { message: 'unit' }).max(20, { message: 'unit' }),
});
