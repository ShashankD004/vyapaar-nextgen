import { z } from 'zod';
import { validate } from '@vyapaar/shared';

export const createNoteSchema = z.object({
  note: z
    .string({ required_error: 'Note text is required' })
    .trim()
    .min(1, 'Note cannot be empty')
    .max(5000, 'Note text exceeds maximum length of 5000 characters')
});

export function validateCreateNote(data) {
  return validate(createNoteSchema, data);
}
