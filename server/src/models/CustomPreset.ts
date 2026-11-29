import mongoose, { Schema, type Document } from 'mongoose';

export interface ICustomPreset extends Document {
  ownerAddress: string;
  name: string;
  kind: 'theme' | 'filter' | 'ai-crew' | 'workspace-layout';
  config: Record<string, unknown>;
  isPublic: boolean;
  daoProposalId?: number;
  createdAt: Date;
  updatedAt: Date;
}

const CustomPresetSchema = new Schema<ICustomPreset>(
  {
    ownerAddress: { type: String, default: 'local', index: true },
    name: { type: String, required: true, trim: true },
    kind: { type: String, enum: ['theme', 'filter', 'ai-crew', 'workspace-layout'], required: true },
    config: { type: Schema.Types.Mixed, required: true },
    isPublic: { type: Boolean, default: false },
    daoProposalId: { type: Number },
  },
  { timestamps: true }
);

export const CustomPresetModel = mongoose.model<ICustomPreset>('CustomPreset', CustomPresetSchema);
