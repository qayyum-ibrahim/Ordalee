'use client';

import { useState, useMemo, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChipGroup } from '@/components/ui/chip';
import { FitMoney, Money } from '@/components/ui/money';
import { Textarea } from '@/components/ui/textarea';
import { Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { CreditCustomerFields, readCreditCustomer } from '@/features/customers/components/CreditCustomerFields';
import { Customer } from '@/features/customers/utils/customers';
import { ProductInput } from '@/features/products/api/productsApi';
import { ProductPicker } from '@/features/products/components/ProductPicker';
import { ProductOption } from '@/features/products/hooks/useProducts';
import { MAX_PRODUCT_NAME, productNameKey } from '@/features/products/utils/productName';
import { parseCost } from '@/features/profit/utils/cost';
import { cn } from '@/lib/utils';
import { ItemRow, ReceiptItemFields } from './ReceiptItemFields';
import { calculateCredit, calculateTotals } from '../utils/calculateTotals';
import { changeQuantity, parseQuantity } from '../utils/quantity';
import { PAYMENT_METHODS } from '../utils/paymentMethods';
import { CreateReceiptInput, DiscountType, PaymentMethod } from '../api/receiptsApi';

interface ReceiptFormProps {
  currency: string;
  taxPercentage: number;
  products: ProductOption[];
  customers: Customer[];
  onSubmit: (input: Omit<CreateReceiptInput, 'clientReceiptId'>, newProducts: ProductInput[]) => void;
  isPending: boolean;
}

function emptyRow(): ItemRow {
  return { localId: crypto.randomUUID(), name: '', quantity: '1', unitPriceMajor: '' };
}

function isBlank(row: ItemRow): boolean {
  return !row.name.trim() && !row.unitPriceMajor;
}

type Settlement = 'full' | 'part' | 'none';

const SETTLEMENTS: { value: Settlement; label: string }[] = [
  { value: 'full', label: 'Paid in full' },
  { value: 'part', label: 'Part paid' },
  { value: 'none', label: 'Not paid' },
];

const DISCOUNT_TYPES: { value: DiscountType; label: string }[] = [
  { value: 'flat', label: 'Amount' },
  { value: 'percentage', label: 'Percent' },
];

export function ReceiptForm({ currency, taxPercentage, products, customers, onSubmit, isPending }: ReceiptFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [rows, setRows] = useState<ItemRow[]>(() => [emptyRow()]);
  // With saved products, the empty item box waits until it is asked for.
  const [isTyping, setIsTyping] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [discountType, setDiscountType] = useState<DiscountType | 'none'>('none');
  const [discountValue, setDiscountValue] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [settlement, setSettlement] = useState<Settlement>('full');
  const [paidNow, setPaidNow] = useState('');
  const [creditPhone, setCreditPhone] = useState('');
  const [pickedCustomer, setPickedCustomer] = useState<Customer | null>(null);
  const [creditError, setCreditError] = useState('');

  function updateRow(localId: string, patch: Partial<ItemRow>) {
    setRows((prev) => prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row)));
  }
  function typeItem() {
    setIsTyping(true);
    setRows((prev) => [...prev.filter((row) => !isBlank(row)), { ...emptyRow(), focusOnShow: true }]);
  }
  function removeRow(localId: string) {
    setRows((prev) => {
      const rest = prev.filter((row) => row.localId !== localId);
      return rest.length > 0 ? rest : [emptyRow()];
    });
    setIsTyping(false);
  }
  function pickProduct(product: ProductOption) {
    setRows((prev) => {
      // A second tap means one more, even if the price was changed.
      const same = prev.find((row) => productNameKey(row.name) === product.key);
      if (same) return prev.map((row) => (row === same ? { ...row, quantity: changeQuantity(row.quantity, 1) } : row));
      const picked: ItemRow = {
        ...emptyRow(), name: product.name, unitPriceMajor: String(product.priceMinor / 100), isPicked: true,
        unitCostMajor: product.costMinor === undefined ? undefined : String(product.costMinor / 100),
      };
      return [...prev.filter((row) => !isBlank(row)), picked];
    });
    setIsTyping(false);
  }

  const visibleRows = products.length > 0 && !isTyping ? rows.filter((row) => !isBlank(row)) : rows;
  const productKeys = useMemo(() => new Set(products.map((product) => product.key)), [products]);
  const quantities = useMemo(
    () => new Map(rows.filter((row) => !isBlank(row)).map((row) => [productNameKey(row.name), parseQuantity(row.quantity) ?? 0])),
    [rows]
  );

  function canSaveAsProduct(row: ItemRow): boolean {
    const key = productNameKey(row.name);
    return !row.isPicked && !!key && key.length <= MAX_PRODUCT_NAME && Number(row.unitPriceMajor) > 0 && !productKeys.has(key);
  }

  const parsedItems = useMemo(
    () =>
      rows
        .filter((row) => row.name.trim())
        // A quantity still being typed counts as 0. handleSubmit stops it.
        .map((row) => ({
          name: row.name.trim(),
          quantity: parseQuantity(row.quantity) ?? 0,
          unitPriceMinor: Math.round(Number(row.unitPriceMajor || 0) * 100),
          costMinor: parseCost(row.unitCostMajor),
        })),
    [rows]
  );

  const resolvedDiscountValue = discountValue ? Number(discountValue) : undefined;
  const discountValueMinor =
    discountType === 'flat' && resolvedDiscountValue ? Math.round(resolvedDiscountValue * 100) : resolvedDiscountValue;

  const totals = useMemo(
    () =>
      calculateTotals(
        parsedItems,
        discountType === 'none' ? undefined : discountType,
        discountType === 'none' ? undefined : discountValueMinor,
        taxPercentage
      ),
    [parsedItems, discountType, discountValueMinor, taxPercentage]
  );

  const isCredit = settlement !== 'full';
  const paidNowMinor = settlement === 'part' ? Math.max(0, Math.round(Number(paidNow || 0) * 100)) : 0;

  // The rest of the sale, for the server. A string is what went wrong.
  function readCredit(): Pick<CreateReceiptInput, 'customerName' | 'customerId' | 'customerPhone' | 'paidNowMinor'> | string {
    if (totals.totalMinor === 0) return 'Add a price first. There is nothing to owe yet.';
    if (settlement === 'part' && paidNowMinor === 0) return 'Enter how much they paid, or choose Not paid.';
    if (paidNowMinor >= totals.totalMinor) return 'That covers the whole total. Choose Paid in full.';
    const result = readCreditCustomer(customers, pickedCustomer, customerName, creditPhone);
    if ('error' in result) return result.error;
    const { id, name, phone } = result.customer;
    return { customerName: name, customerId: id, customerPhone: phone, paidNowMinor };
  }

  const canSubmit = parsedItems.length > 0 && !isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const badRow = rows.find((row) => row.name.trim() && parseQuantity(row.quantity) === null);
    if (badRow) {
      setShowErrors(true);
      const box = document.getElementById(`qty-${badRow.localId}`);
      box?.focus();
      // Away from the Save panel, which would cover the message.
      box?.scrollIntoView({ block: 'center' });
      return;
    }
    const credit = isCredit ? readCredit() : {};
    if (typeof credit === 'string') {
      setCreditError(credit);
      document.getElementById('credit-section')?.scrollIntoView({ block: 'center' });
      return;
    }
    const newProducts = new Map<string, ProductInput>();
    for (const row of rows) {
      if (row.saveAsProduct && canSaveAsProduct(row)) {
        newProducts.set(productNameKey(row.name), { name: row.name, priceMinor: Math.round(Number(row.unitPriceMajor) * 100), costMinor: parseCost(row.unitCostMajor) });
      }
    }
    onSubmit({
      customerName: customerName.trim() || undefined,
      items: parsedItems,
      discountType: discountType === 'none' ? undefined : discountType,
      discountValue: discountType === 'none' ? undefined : discountValueMinor,
      notes: notes.trim() || undefined,
      paymentMethod,
      clientCreatedAt: new Date().toISOString(),
      ...credit,
    }, [...newProducts.values()]);
  }

  return (
    <form onSubmit={handleSubmit} className="md:grid md:grid-cols-[1fr_20rem] md:items-start md:gap-8">
      <div className="space-y-6 pb-44 md:pb-0">
        {/* On credit, the name is asked for next to what is owed. */}
        {!isCredit && (
          <div className="space-y-1.5">
            <Label htmlFor="customerName">Customer name (optional)</Label>
            <Input id="customerName" autoComplete="off" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>
        )}

        {products.length > 0 && (
          <section>
            <h2 className="label-caps mb-2 text-muted-foreground">Your products</h2>
            <ProductPicker products={products} currency={currency} quantities={quantities} onPick={pickProduct} />
          </section>
        )}

        <fieldset className="min-w-0">
          <legend className="label-caps mb-2 text-muted-foreground">Items</legend>
          <div className="space-y-3">
            {visibleRows.map((row, i) => (
              <ReceiptItemFields key={row.localId} row={row} label={visibleRows.length > 1 ? `Item ${i + 1}` : 'Item name'}
                canRemove={rows.length > 1 || !isBlank(row)} canSaveAsProduct={canSaveAsProduct(row)} showErrors={showErrors}
                onChange={(patch) => updateRow(row.localId, patch)} onRemove={() => removeRow(row.localId)}
                onFocus={() => { if (!row.isPicked) setIsTyping(true); }} />
            ))}
          </div>
          {visibleRows.length === 0 && <p className="mb-3 text-muted-foreground">Tap a product to add it.</p>}
          <Button type="button" variant="outline" className={cn('w-full', visibleRows.length > 0 && 'mt-3')} onClick={typeItem}>
            <Plus className="h-5 w-5" />{products.length > 0 ? 'Type another item' : 'Add item'}
          </Button>
        </fieldset>

        <section id="credit-section">
          <h2 className="label-caps mb-2 text-muted-foreground">Payment</h2>
          <ChipGroup label="Payment" options={SETTLEMENTS} value={settlement} onChange={(value) => { setSettlement(value); setCreditError(''); }} />
          {isCredit && (
            <Card className="mt-3 space-y-4 p-4">
              {settlement === 'part' && (
                <div className="space-y-1.5">
                  <Label htmlFor="paidNow">Amount paid now</Label>
                  <Input id="paidNow" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={paidNow} onChange={(e) => { setPaidNow(e.target.value); setCreditError(''); }} />
                </div>
              )}
              <CreditCustomerFields customers={customers} currency={currency} picked={pickedCustomer} name={customerName} phone={creditPhone}
                onPick={(customer) => { setPickedCustomer(customer); setCustomerName(customer?.name ?? ''); setCreditPhone(''); setCreditError(''); }}
                onNameChange={(name) => { setCustomerName(name); setCreditError(''); }}
                onPhoneChange={(phone) => { setCreditPhone(phone); setCreditError(''); }} />
              {creditError && <p role="alert" className="text-sm text-destructive">{creditError}</p>}
            </Card>
          )}
        </section>

        {settlement !== 'none' && (
          <div>
            <p className="label-caps mb-2 text-muted-foreground">Paid by</p>
            <ChipGroup label="Paid by" options={PAYMENT_METHODS} value={paymentMethod} onChange={setPaymentMethod} />
          </div>
        )}

        {discountType !== 'none' && (
          <div>
            <div className="flex items-center justify-between">
              <p className="label-caps text-muted-foreground">Discount</p>
              <Button type="button" variant="ghost" className="-mr-3 px-3 text-sm text-primary"
                onClick={() => { setDiscountType('none'); setDiscountValue(''); }}>Remove</Button>
            </div>
            <ChipGroup label="Discount type" options={DISCOUNT_TYPES} value={discountType}
              onChange={(value) => { setDiscountType(value); setDiscountValue(''); }} />
            <Input type="number" inputMode="decimal" min="0" max={discountType === 'percentage' ? 100 : undefined} step={discountType === 'flat' ? '0.01' : '1'}
              aria-label={discountType === 'flat' ? 'Discount amount' : 'Discount percent'} placeholder={discountType === 'flat' ? '0.00' : '10'}
              className="mt-3" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </div>
        )}

        {showNotes && (
          <div className="space-y-1.5">
            <Label htmlFor="notes">Note</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        )}

        {(discountType === 'none' || !showNotes) && (
          <div className="-ml-3 flex flex-wrap">
            {discountType === 'none' && <Button type="button" variant="ghost" className="px-3 text-primary" onClick={() => setDiscountType('flat')}>+ Add discount</Button>}
            {!showNotes && <Button type="button" variant="ghost" className="px-3 text-primary" onClick={() => setShowNotes(true)}>+ Add note</Button>}
          </div>
        )}
      </div>

      <div className="footer-safe-bottom fixed inset-x-0 bottom-0 z-30 rounded-t-2xl bg-card px-5 pt-4 shadow-[0_-8px_24px_rgba(40,62,120,0.08)] md:sticky md:top-8 md:rounded-2xl md:pt-5 md:shadow-(--shadow-lift)">
        {(totals.discountAmountMinor > 0 || taxPercentage > 0) && (
          <dl className="mb-2 space-y-0.5 text-sm text-muted-foreground">
            <div className="flex justify-between"><dt>Subtotal</dt><dd><Money minor={totals.subtotalMinor} currency={currency} className="font-medium" /></dd></div>
            {totals.discountAmountMinor > 0 && (
              <div className="flex justify-between"><dt>Discount</dt><dd>−<Money minor={totals.discountAmountMinor} currency={currency} className="font-medium" /></dd></div>
            )}
            {taxPercentage > 0 && (
              <div className="flex justify-between"><dt>Tax ({taxPercentage}%)</dt><dd><Money minor={totals.taxAmountMinor} currency={currency} className="font-medium" /></dd></div>
            )}
          </dl>
        )}
        <div className="mb-3 flex items-end justify-between gap-4">
          <span className="label-caps pb-1.5 text-muted-foreground">Total</span>
          <div className="min-w-0 flex-1 text-right"><FitMoney minor={totals.totalMinor} currency={currency} maxRem={1.625} /></div>
        </div>
        {isCredit && (
          <div className="-mt-2 mb-3 flex justify-between font-semibold text-warning">
            <span>Balance to pay</span><Money minor={calculateCredit(totals.totalMinor, paidNowMinor)} currency={currency} />
          </div>
        )}
        <Button type="submit" disabled={!canSubmit} className="w-full">{isPending ? 'Saving…' : 'Save sale'}</Button>
      </div>
    </form>
  );
}
