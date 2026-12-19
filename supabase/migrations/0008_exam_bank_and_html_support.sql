-- ============================================================================
-- BatchHub Migration 0008: Exam Bank Category & HTML Support
-- - Adds `exam_bank` to `public.resource_category` enum
-- - Updates private `batchhub-resources` bucket to allow `text/html` MIME type
-- - Keeps bucket strictly private with existing RLS policies intact
-- - Never modifies existing resources or applied migrations 0001-0007
-- ============================================================================

-- 1. Add the fifth resource category: exam_bank
ALTER TYPE public.resource_category ADD VALUE IF NOT EXISTS 'exam_bank';

-- 2. Extend allowed MIME types on private `batchhub-resources` bucket
UPDATE storage.buckets
SET
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-zip-compressed',
    'text/plain',
    'text/csv',
    'text/html',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
WHERE id = 'batchhub-resources';
