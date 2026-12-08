import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema({
  id: { type: String, default: randomUUID, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
}, {
  id: false,
  versionKey: false,
  toJSON: { transform: (_doc, result) => { delete result._id; return result; } },
});

export default mongoose.model('Client', clientSchema);
