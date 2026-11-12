import { z } from 'zod';
import { validate, uuidSchema } from '@vyapaar/shared';

function normalizeTagKeys(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const out = { ...raw };
  delete out.organizationId;
  delete out.organization_id;
  if (out.tagName === undefined && out.tag_name !== undefined) {
    out.tagName = out.tag_name;
  }
  return out;
}

export const createTagSchema = z.preprocess(
  normalizeTagKeys,
  z.object({
    tagName: z
      .string({ required_error: 'Tag name is required' })
      .trim()
      .min(2, 'Tag name must be at least 2 characters')
      .max(100),
    description: z.string().trim().max(255).optional().nullable()
  })
);

export const updateTagSchema = z.preprocess(
  normalizeTagKeys,
  z.object({
    tagName: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(255).optional().nullable()
  })
);

export const assignTagSchema = z.object({
  tagId: uuidSchema
});

export const assignTagsSchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== 'object') return raw;
    if (Array.isArray(raw.tagIds)) return { tagIds: raw.tagIds };
    if (raw.tagId) return { tagIds: [raw.tagId] };
    if (raw.tag_id) return { tagIds: [raw.tag_id] };
    return raw;
  },
  z.object({
    tagIds: z.array(uuidSchema).min(1, 'At least one valid tag ID is required')
  })
);

export function validateCreateTag(data) {
  return validate(createTagSchema, data);
}

export function validateUpdateTag(data) {
  return validate(updateTagSchema, data);
}

export function validateAssignTag(data) {
  return validate(assignTagSchema, data);
}

export function validateAssignTags(data) {
  return validate(assignTagsSchema, data);
}
