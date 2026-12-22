// Keep in step with backend/src/shared/utils/name.ts

export function cleanName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// "Rice", " rice " and "RICE" are the same name.
export function nameKey(name: string): string {
  return cleanName(name).toLowerCase();
}

// For search: "ewa" also finds "Ẹwà".
export function searchKey(text: string): string {
  return nameKey(text).normalize('NFD').replace(/\p{M}/gu, '');
}
