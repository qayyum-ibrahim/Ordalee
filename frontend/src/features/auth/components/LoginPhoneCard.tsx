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
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Phone number</p>
          <p className="text-sm text-muted-foreground">
            {user.phone ? formatPhone(user.phone) : 'Add your number to log in with it. Your email still works.'}
          </p>
        </div>
        {!isEditing && (
          <Button variant="ghost" className="-mr-2 px-3 text-primary" onClick={() => setIsEditing(true)}>{user.phone ? 'Change' : 'Add'}</Button>
        )}
      </div>
      {isEditing && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-border pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="loginPhone">New phone number</Label>
            <Input id="loginPhone" type="tel" autoComplete="tel" placeholder="0803 123 4567" value={phone}
              onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="loginPhonePassword">Your password</Label>
            <PasswordInput id="loginPhonePassword" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {(formError || mutation.isError) && (
            <p role="alert" className="text-sm text-destructive">{formError || getApiErrorMessage(mutation.error)}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" onClick={() => { mutation.reset(); close(); }}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save number'}</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
