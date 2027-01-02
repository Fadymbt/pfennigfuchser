import { z } from 'zod';

const PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 500; // for the choices of a select field

export const pageQuery = z.object({
  search: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

/** Like pageQuery, for lists whose entries can be archived. */
export const archivePageQuery = pageQuery.extend({
  archived: z.stringbool().default(false),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(PAGE_SIZE),
});

export const toRange = (page: number, pageSize = PAGE_SIZE) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export const countPages = (found: number, pageSize = PAGE_SIZE) =>
  Math.max(1, Math.ceil(found / pageSize));
