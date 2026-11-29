import mongoose, { Schema, type Document } from 'mongoose';

export interface IProject extends Document {
  userId: string;
  walletAddress?: string;
  name: string;
  type: 'canvas' | 'photo' | 'video' | 'audio';
  data: Record<string, unknown>;
  thumbnail?: string;
  tags: string[];
  nftTokenId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    userId: { type: String, default: 'local-creator', index: true },
    walletAddress: { type: String, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    type: { type: String, enum: ['canvas', 'photo', 'video', 'audio'], required: true },
    data: { type: Schema.Types.Mixed, default: {} },
    thumbnail: { type: String },
    tags: { type: [String], default: [] },
    nftTokenId: { type: String },
  },
  { timestamps: true }
);

export const ProjectModel = mongoose.model<IProject>('Project', ProjectSchema);
