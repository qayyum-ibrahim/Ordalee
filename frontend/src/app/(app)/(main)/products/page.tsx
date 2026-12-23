'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { LoadError } from '@/components/ui/load-error';
import { Money } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { deleteProductRequest, ProductInput, updateProductRequest } from '@/features/products/api/productsApi';
import { ProductForm } from '@/features/products/components/ProductForm';
import { ProductOption, useProducts } from '@/features/products/hooks/useProducts';
import { addProducts } from '@/features/products/offline/productSync';
import { searchKey } from '@/features/products/utils/productName';
import { cn } from '@/lib/utils';
import { formatMinor } from '@/lib/utils/money';
import { getApiErrorMessage } from '@/lib/utils/apiError';

export default function ProductsPage() {
  const { data: business } = useMyBusiness();
  const { products, isLoading, isError, refetch } = useProducts(business?._id);
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ProductOption | null>(null);
  const [search, setSearch] = useState('');

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['products', business?._id] });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ProductInput }) => updateProductRequest(business!._id, id, input),
    onSuccess: async () => { await refresh(); setEditingId(null); toast.success('Product saved.'); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteProductRequest(business!._id, id),
    onSuccess: async () => { await refresh(); setEditingId(null); toast.success('Product removed.'); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  if (!business) return null;

  async function handleAdd(input: ProductInput) {
    try {
      await addProducts(business!._id, [input]);
      toast.success(`${input.name} added.`);
    } catch {
      toast.error("Couldn't save the product. Try again.");
    }
  }

  const wanted = searchKey(search);
  const shown = products
    .filter((product) => searchKey(product.name).includes(wanted))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 md:px-0 md:pt-0">
      <h1 className="text-[1.625rem] leading-8 font-bold">Products</h1>
      <p className="mt-1 mb-4 text-muted-foreground">Save what you sell often, then add it to a sale with one tap.</p>

      {isAdding ? (
        <Card className="p-4">
          <ProductForm products={products} submitLabel="Add" onSubmit={handleAdd} onCancel={() => setIsAdding(false)} />
        </Card>
      ) : (
        <Button className="w-full" onClick={() => { setIsAdding(true); setEditingId(null); }}><Plus className="h-5 w-5" />Add product</Button>
      )}

      <div className="mt-5">
        {products.length > 8 && (
          <div className="relative mb-3">
            <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label="Search products" placeholder="Search products" className="pl-11" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}

        {products.length > 0 ? (
          shown.length > 0 ? (
            <Card className="px-4">
              <ul>
                {shown.map((product) => (
                  <li key={product.id ?? product.key} className="border-b border-border py-3 last:border-0">
                    {product.id && product.id === editingId ? (
                      <div className="py-1">
                        <ProductForm editing={product} products={products} submitLabel="Save" isPending={updateMutation.isPending}
                          onSubmit={(input) => updateMutation.mutate({ id: product.id!, input })} onCancel={() => setEditingId(null)} />
                        <Button variant="destructive" className="mt-2 w-full" disabled={removeMutation.isPending} onClick={() => setRemoving(product)}>
                          {removeMutation.isPending ? 'Removing…' : 'Remove product'}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold wrap-anywhere">{product.name}</p>
                          <Money minor={product.priceMinor} currency={business.currency} className="text-sm font-medium text-muted-foreground" />
                          <p className={cn('text-sm', product.costMinor === undefined ? 'text-warning' : product.costMinor > product.priceMinor ? 'text-destructive' : 'text-success')}>
                            {product.costMinor === undefined ? 'No cost yet'
                              : product.costMinor > product.priceMinor ? `You lose ${formatMinor(product.costMinor - product.priceMinor, business.currency)} on each`
                              : `You make ${formatMinor(product.priceMinor - product.costMinor, business.currency)} on each`}
                          </p>
                        </div>
                        {product.id ? (
                          <Button variant="ghost" className="-mr-2 px-3 text-primary" aria-label={`Edit ${product.name}`}
                            onClick={() => { setEditingId(product.id!); setIsAdding(false); }}>Edit</Button>
                        ) : (
                          <span className="shrink-0 text-sm font-medium text-warning"><span aria-hidden="true">● </span>Waiting to sync</span>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Card className="p-6 text-center text-muted-foreground">No products match this search.</Card>
          )
        ) : isLoading ? (
          <Skeleton className="h-56 rounded-2xl" />
        ) : isError ? (
          <LoadError message="We couldn't load your products." onRetry={() => void refetch()} />
        ) : (
          <Card className="p-6 text-center text-muted-foreground">Your products will show here.</Card>
        )}
      </div>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title={`Remove ${removing?.name ?? 'product'}?`}
        description="It will no longer show when you record a sale. Your past sales stay the same."
        confirmLabel="Remove product"
        cancelLabel="Keep product"
        destructive
        onConfirm={() => { if (removing?.id) removeMutation.mutate(removing.id); setRemoving(null); }}
      />
    </div>
  );
}
