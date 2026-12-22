import { Schema, model, Document, Types } from 'mongoose';

// One document per logged-in device, so logging in on a laptop does not log
// the phone out.
export interface ISession extends Document {
  userId: Types.ObjectId;
  tokenHash: string;
  previousTokenHash?: string;
  rotatedAt: Date;
  expiresAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true },
    previousTokenHash: { type: String },
    rotatedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// MongoDB removes a session by itself once it expires.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = model<ISession>('Session', sessionSchema);
