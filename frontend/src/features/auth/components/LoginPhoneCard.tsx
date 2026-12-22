'use client';

import { useState, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updatePhoneRequest, CurrentUser } from '../api/authApi';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { formatPhone, normalizePhone } from '@/lib/utils/phone';
import { getApiErrorMessage } from '@/lib/utils/apiError';

export function LoginPhoneCard() {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const mutation = useMutation({
    mutationFn: () => updatePhoneRequest(phone, password),
    onSuccess: (data) => {
      queryClient.setQueryData<CurrentUser>(['auth', 'me'], (current) => current && { ...current, phone: data.phone });
      close();
    },
  });

  function close() {
    setIsEditing(false);
    setPhone('');
    setPassword('');
    setFormError('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!normalizePhone(phone)) return setFormError('Enter a valid phone number, like 0803 123 4567.');
    setFormError('');
    mutation.mutate();
  }

  if (!user) return null;

  return (
    <Card elevation="sm" className="mt-6 p-5">
      <h2 className="mb-1 text-sm font-medium text-muted-foreground">Login phone number</h2>
      <p className="mb-4 text-sm">
        {user.phone ? formatPhone(user.phone) : 'Add your number so you can log in with it. Your email will still work.'}
      </p>
      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="loginPhone">Phone number</Label>
            <Input id="loginPhone" type="tel" autoComplete="tel" placeholder="0803 123 4567" value={phone}
              onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="loginPhonePassword">Your password</Label>
            <PasswordInput id="loginPhonePassword" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {(formError || mutation.isError) && (
            <p role="alert" className="text-sm text-red-600">{formError || getApiErrorMessage(mutation.error)}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" onClick={() => { mutation.reset(); close(); }}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save number'}</Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" className="w-full" onClick={() => setIsEditing(true)}>
          {user.phone ? 'Change number' : 'Add phone number'}
        </Button>
      )}
    </Card>
  );
}
