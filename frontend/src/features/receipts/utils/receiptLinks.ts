// One fixed page for every receipt, with the receipt named after the "?".
// A page per receipt could not be saved on the device ahead of time.
export function receiptLink(id: string): string {
  return `/receipts/view?id=${id}`;
}

// For a receipt made on this device, synced or not.
export function deviceReceiptLink(clientReceiptId: string): string {
  return `/receipts/view?ref=${clientReceiptId}`;
}
