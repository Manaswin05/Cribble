import mongoose, { Schema, type Document } from 'mongoose';

export interface ITemplate extends Document {
  name: string;
  category: string;
  type: 'canvas' | 'photo' | 'video' | 'audio';
  thumbnail?: string;
  tags: string[];
  data: Record<string, unknown>;
  premium: boolean;
  usageCount: number;
  createdAt: Date;
}

const TemplateSchema = new Schema<ITemplate>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    type: { type: String, enum: ['canvas', 'photo', 'video', 'audio'], default: 'canvas' },
    thumbnail: { type: String },
    tags: { type: [String], default: [] },
    data: { type: Schema.Types.Mixed, required: true },
    premium: { type: Boolean, default: false },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const TemplateModel = mongoose.model<ITemplate>('Template', TemplateSchema);
