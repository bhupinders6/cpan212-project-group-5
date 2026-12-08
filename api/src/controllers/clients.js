import { z } from 'zod';
import Client from '../models/client.js';

const clientSchema = z.object({
  name: z.string().trim().min(1, 'Name must not be empty.'),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(1, 'Phone must not be empty.'),
}).strict();

function validateBody(schema, req, res) {
  const result = schema.safeParse(req.body);
  if (result.success) return result.data;

  const details = result.error.issues.map(issue => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  res.status(400).json({ error: 'Validation failed.', details });
  return null;
}

export const registerClient = async (req, res) => {
  const data = validateBody(clientSchema, req, res);
  if (!data) return;

  try {
    const client = await Client.create(data);
    res.status(201).json(client);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ error: 'A client with this email is already registered.' });
    }
    throw error;
  }
};
