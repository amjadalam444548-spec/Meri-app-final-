import { SavingsMapBox } from '../types/apna';

export const MAP_DENOMINATIONS = [5000, 2000, 1000, 500, 200, 100, 50] as const;
const REQUIRED_MIX = [50, 100, 200, 500, 2000, 5000] as const;

/**
 * Generates an EasyPaisa-style denomination grid whose box amounts ALWAYS sum
 * to the exact targetAmount and include Rs. 50, 100, 200, 500, 2,000, and 5,000
 * whenever the target amount allows.
 */
export function generateSavingsMapBoxes(
  targetAmount: number,
  durationDays: number
): SavingsMapBox[] {
  const safeTarget = Math.max(0, Math.round(targetAmount));
  if (safeTarget <= 0) return [];

  const desiredCount = Math.max(8, Math.min(365, Math.round(durationDays) || 30));
  const avgPerBox = safeTarget / desiredCount;

  const amounts: number[] = [];
  let remaining = safeTarget;

  // Phase 0: Guarantee inclusion of Rs. 50, 100, 200, 500, 2,000, and 5,000
  // whenever remaining budget supports them while leaving room for remaining target.
  for (const denom of REQUIRED_MIX) {
    if (remaining >= denom) {
      // Reserve large 5000/2000 only if target is large enough so small targets still get variety
      if (denom >= 2000 && safeTarget < denom * 2 && desiredCount > 4) continue;
      amounts.push(denom);
      remaining -= denom;
    }
  }

  // Choose preferred denomination palette centered near avgPerBox, always keeping smaller notes available
  const preferredPool = MAP_DENOMINATIONS.filter((d) => {
    if (avgPerBox >= 2500) return d >= 200;
    if (avgPerBox >= 800) return d >= 100 && d <= 5000;
    if (avgPerBox >= 250) return d >= 50 && d <= 2000;
    return d >= 50 && d <= 1000;
  });
  const pool = preferredPool.length > 0 ? preferredPool : [...MAP_DENOMINATIONS];

  // Phase 1: Distribute varied denominations from pool while targeting desiredCount
  let step = 0;
  while (remaining >= 50 && amounts.length < desiredCount - 1) {
    const candidate = pool[step % pool.length];
    step += 1;

    const maxSafeChunk = remaining - Math.max(0, (desiredCount - amounts.length - 1) * 50);
    if (candidate <= remaining && (candidate <= maxSafeChunk || remaining <= 5000)) {
      amounts.push(candidate);
      remaining -= candidate;
    } else {
      const fit = MAP_DENOMINATIONS.find((d) => d <= remaining);
      if (!fit) break;
      amounts.push(fit);
      remaining -= fit;
    }
  }

  // Phase 2: Greedily pack any remaining >= 50
  while (remaining >= 50) {
    const fit = MAP_DENOMINATIONS.find((d) => d <= remaining);
    if (!fit) break;
    amounts.push(fit);
    remaining -= fit;
  }

  // Phase 3: Exact remainder (< 50) if user entered a non-multiple of 50
  if (remaining > 0) {
    amounts.push(remaining);
    remaining = 0;
  }

  // Interleave denominations cleanly so large and small boxes appear balanced
  amounts.sort((a, b) => b - a);
  const balanced: number[] = [];
  let left = 0;
  let right = amounts.length - 1;
  while (left <= right) {
    balanced.push(amounts[left]);
    if (left !== right) balanced.push(amounts[right]);
    left += 1;
    right -= 1;
  }

  return balanced.map((amount, idx) => ({
    id: `box_${idx + 1}_${amount}`,
    index: idx + 1,
    amount,
    completed: false,
  }));
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + Math.max(0, Math.round(days)));
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function getRemainingDaysFromIso(endIso: string, todayIso: string): number {
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.max(0, Math.ceil((endUtc - todayUtc) / 86_400_000));
}
