import { z } from 'zod';

const PAGE_SIZE = 20;

export const pageQuery = z.object({
  search: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

/** Like pageQuery, for lists whose entries can be archived. */
export const archivePageQuery = pageQuery.extend({
  archived: z.stringbool().default(false),
});

export const toRange = (page: number) => ({
  skip: (page - 1) * PAGE_SIZE,
  take: PAGE_SIZE,
});

export const countPages = (found: number) =>
  Math.max(1, Math.ceil(found / PAGE_SIZE));
