const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * Converts Urdu (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII (0-9)
 * and strips grouping separators (, ٬ spaces).
 */
export function normalizeDigits(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const uIdx = URDU_DIGITS.indexOf(ch);
    if (uIdx !== -1) {
      out += String(uIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx !== -1) {
      out += String(aIdx);
      continue;
    }
    if (ch === '٬' || ch === '٫') {
      if (ch === '٫') out += '.';
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Parses an amount string entered in English ("50000"), formatted ("50,000"),
 * or Urdu ("۵۰۰۰۰") into an exact numeric value without rounding or losing digits.
 * Returns null if invalid or empty.
 */
export function parseAmountInput(raw: string): number | null {
  const normalized = normalizeDigits(raw).replace(/[,\s]/g, '').trim();
  if (!normalized) return null;
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  return num;
}

/**
 * Formats a numeric value or raw digit string with commas (e.g. 50000 -> "50,000")
 * without rounding, cutting, or changing any digits.
 */
export function formatAmountWithCommas(value: string | number): string {
  const rawStr = typeof value === 'number' ? String(value) : normalizeDigits(value);
  const cleaned = rawStr.replace(/,/g, '').trim();
  if (!cleaned) return '';

  const parts = cleaned.split('.');
  const intPart = parts[0].replace(/\D/g, '');
  if (!intPart && parts.length === 1) return '';

  const formattedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (parts.length > 1) {
    const decPart = parts.slice(1).join('').replace(/\D/g, '');
    return `${formattedInt}.${decPart}`;
  }
  return formattedInt;
}

/**
 * Sanitizes and comma-formats live user typing while accepting English digits,
 * Urdu digits (۵۰۰۰۰), and commas.
 */
export function formatLiveAmountInput(raw: string): string {
  const normalized = normalizeDigits(raw).replace(/,/g, '');
  if (!normalized.trim()) return '';

  // Allow digits and at most one decimal point
  let seenDot = false;
  let clean = '';
  for (const ch of normalized) {
    if (ch >= '0' && ch <= '9') {
      clean += ch;
    } else if (ch === '.' && !seenDot) {
      seenDot = true;
      clean += clean === '' ? '0.' : '.';
    }
  }
  if (!clean) return '';

  const dotIdx = clean.indexOf('.');
  if (dotIdx === -1) {
    return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  const intPart = clean.slice(0, dotIdx).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const decPart = clean.slice(dotIdx + 1);
  return `${intPart}.${decPart}`;
}

/**
 * Formats currency accurately with commas, never cutting or hiding digits.
 */
export function formatRsExact(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rs. 0';
  const safe = Math.max(0, amount);
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(safe);
  return `Rs. ${formatted}`;
}

/**
 * Converts ISO YYYY-MM-DD to DD/MM/YYYY.
 */
export function isoToDdmmyyyy(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Validates a DD/MM/YYYY date (supports English and Urdu digits)
 * and converts to ISO YYYY-MM-DD, or returns null if invalid.
 */
export function ddmmyyyyToIso(input: string): string | null {
  const normalized = normalizeDigits(input).trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(normalized);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Auto-formats typed DDMMYYYY digits into DD/MM/YYYY as the user types.
 */
export function formatLiveDateInput(raw: string): string {
  const normalized = normalizeDigits(raw);
  // Keep digits and slashes cleanly
  const digits = normalized.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
