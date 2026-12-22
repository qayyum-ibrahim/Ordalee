import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  // Every account has a phone, an email, or both.
  phone?: string;
  email?: string;
  passwordHash: string;
  emailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  refreshTokenHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    // sparse: many accounts have no email (or no phone), and only the values
    // that exist have to be unique.
    phone: { type: String, unique: true, sparse: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    // select: false — never comes back unless a query explicitly asks for it,
    // so a stray User.find() can't leak a hash into an API response.
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokenHash: { type: String, select: false },
  },
  // Indexes are built by ensureUserIndexes() at startup, which first removes
  // the old email index that did not allow accounts without an email.
  { timestamps: true, autoIndex: false }
);

userSchema.pre('validate', function () {
  if (!this.phone && !this.email) this.invalidate('phone', 'A phone number or email is required.');
});

export const User = model<IUser>('User', userSchema);

export async function ensureUserIndexes(): Promise<void> {
  await User.createCollection();
  const indexes = await User.collection.indexes();
  const oldEmailIndex = indexes.find((index) => index.name === 'email_1' && !index.sparse);
  if (oldEmailIndex) await User.collection.dropIndex('email_1');
  await User.createIndexes();
}
