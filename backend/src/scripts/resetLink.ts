import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../modules/auth/models/User.model';
import { generateVerificationToken } from '../modules/auth/utils/verificationToken';
import { normalizePhone } from '../shared/utils/phone';

// Makes a password reset link for a phone account.
//   npm run reset-link -- 08031234567
//
// Send the link only to the account's own number on WhatsApp, never to a
// different number that asks for it. That is what proves who owns the account.
async function main() {
  const phone = normalizePhone(process.argv[2] ?? '');
  if (!phone) throw new Error('Give a valid phone number: npm run reset-link -- 08031234567');

  await connectDB();
  const user = await User.findOne({ phone });
  if (!user) throw new Error(`No account uses ${phone}.`);

  const { rawToken, hashedToken, expiresAt } = generateVerificationToken(60 * 60 * 1000);
  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = expiresAt;
  await user.save();

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  console.log(`Send this only to ${phone}. It works once and expires in 1 hour:`);
  console.log(`${frontendUrl}/reset-password?token=${rawToken}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
