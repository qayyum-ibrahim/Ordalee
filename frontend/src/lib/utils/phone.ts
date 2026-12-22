// Keep in step with backend/src/shared/utils/phone.ts
// Numbers are always stored as +<country code><number>, so 0803..., 234803...
// and +234 803... all point to the same account. A number with no country
// code is treated as Nigerian.
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;

  let digits = trimmed.replace(/\D/g, '');
  let isInternational = trimmed.startsWith('+');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
    isInternational = true;
  }

  const nigerian = digits.match(/^(?:234)?0?([789][01]\d{8})$/);
  if (nigerian && (!isInternational || digits.startsWith('234'))) return `+234${nigerian[1]}`;

  if (isInternational && !digits.startsWith('234') && /^[1-9]\d{7,14}$/.test(digits)) return `+${digits}`;
  return null;
}

// +2348031234567 -> 0803 123 4567. Other countries stay in full.
export function formatPhone(phone: string): string {
  const nigerian = phone.match(/^\+234(\d{3})(\d{3})(\d{4})$/);
  return nigerian ? `0${nigerian[1]} ${nigerian[2]} ${nigerian[3]}` : phone;
}
