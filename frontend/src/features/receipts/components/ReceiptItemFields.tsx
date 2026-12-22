import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { changeQuantity, parseQuantity } from '../utils/quantity';

export interface ItemRow {
  localId: string;
  name: string;
  quantity: string;
  unitPriceMajor: string;
  // Chosen from the saved products, so the name is already right.
  isPicked?: boolean;
  saveAsProduct?: boolean;
  focusOnShow?: boolean;
}

interface ReceiptItemFieldsProps {
  row: ItemRow;
  label: string;
  canRemove: boolean;
  canSaveAsProduct: boolean;
  showErrors: boolean;
  onChange: (patch: Partial<ItemRow>) => void;
  onRemove: () => void;
  onFocus: () => void;
}

export function ReceiptItemFields({ row, label, canRemove, canSaveAsProduct, showErrors, onChange, onRemove, onFocus }: ReceiptItemFieldsProps) {
  const removeButton = canRemove && (
    <Button type="button" variant="ghost" size="icon" className="-mr-2 text-muted-foreground" aria-label={`Remove ${row.name || label}`} onClick={onRemove}>
      <X className="h-5 w-5" />
    </Button>
  );
  const quantity = parseQuantity(row.quantity);
  // Not while typing: 0.6 starts with a 0.
  const [isTypingQuantity, setIsTypingQuantity] = useState(false);
  const [hasLeftQuantity, setHasLeftQuantity] = useState(false);
  const hasQuantityError = quantity === null && (showErrors || (hasLeftQuantity && !isTypingQuantity));
  const errorId = `qty-error-${row.localId}`;

  return (
    <Card className="p-4" onFocus={onFocus}>
      {row.isPicked ? (
        <div className="-mt-2 flex items-center justify-between gap-2">
          <p className="min-w-0 font-semibold wrap-anywhere">{row.name}</p>
          {removeButton}
        </div>
      ) : (
        <div className="mb-3 flex items-end gap-1">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label htmlFor={`name-${row.localId}`}>{label}</Label>
            <Input id={`name-${row.localId}`} autoComplete="off" autoFocus={row.focusOnShow} value={row.name} onChange={(e) => onChange({ name: e.target.value })} />
          </div>
          {removeButton}
        </div>
      )}

      <div className={row.isPicked ? 'grid grid-cols-[auto_1fr] gap-3' : 'grid grid-cols-[1fr_2fr] gap-3'}>
        <div className="space-y-1.5">
          <Label htmlFor={`qty-${row.localId}`}>Quantity</Label>
          <div className="flex">
            {row.isPicked && (
              <Button type="button" variant="outline" size="icon" className="h-13 rounded-r-none border-input" aria-label={`One less ${row.name}`}
                disabled={(quantity ?? 0) <= 1} onClick={() => onChange({ quantity: changeQuantity(row.quantity, -1) })}>
                <Minus className="h-5 w-5" />
              </Button>
            )}
            <Input id={`qty-${row.localId}`} type="number" inputMode="decimal" min="0" step="any" value={row.quantity}
              aria-invalid={hasQuantityError} aria-describedby={hasQuantityError ? errorId : undefined}
              className={row.isPicked ? 'w-14 rounded-none min-[350px]:w-16 border-x-0 px-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none' : undefined}
              // Typing 2 should replace the 1, not make 12.
              onFocus={(e) => { e.target.select(); setIsTypingQuantity(true); }}
              onBlur={() => { setIsTypingQuantity(false); setHasLeftQuantity(true); }}
              onChange={(e) => onChange({ quantity: e.target.value })} />
            {row.isPicked && (
              <Button type="button" variant="outline" size="icon" className="h-13 rounded-l-none border-input" aria-label={`One more ${row.name}`}
                onClick={() => onChange({ quantity: changeQuantity(row.quantity, 1) })}>
                <Plus className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`price-${row.localId}`}>Price each</Label>
          <Input id={`price-${row.localId}`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={row.unitPriceMajor}
            onChange={(e) => onChange({ unitPriceMajor: e.target.value })} />
        </div>
      </div>

      {hasQuantityError && <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">Enter a quantity above 0, like 1 or 0.5.</p>}

      {canSaveAsProduct && (
        <label className="mt-2 -mb-2 flex min-h-12 items-center gap-3 font-medium">
          <input type="checkbox" className="h-5 w-5 accent-primary" checked={!!row.saveAsProduct} onChange={(e) => onChange({ saveAsProduct: e.target.checked })} />
          Save as product
        </label>
      )}
    </Card>
  );
}
