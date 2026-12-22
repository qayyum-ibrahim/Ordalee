// Keep in step with frontend/src/lib/utils/name.ts

export function cleanName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// "Rice", " rice " and "RICE" are the same name.
export function nameKey(name: string): string {
  return cleanName(name).toLowerCase();
}
