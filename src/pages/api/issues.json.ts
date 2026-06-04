import type { APIRoute } from 'astro';
import { z } from 'zod';
import { listIssues } from '../../server/repositories/issueRepository';

export const issueQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().optional(),
  status: z.enum(['all', 'open', 'in_progress', 'review', 'done', 'blocked']).default('all'),
  type: z.enum(['all', 'bug', 'feature', 'task', 'change-request']).default('all'),
  priority: z.enum(['all', 'low', 'medium', 'high', 'urgent']).default('all'),
  sort: z
    .enum([
      'updatedAt:desc',
      'updatedAt:asc',
      'priority:desc',
      'priority:asc',
      'dueDate:asc',
      'dueDate:desc',
      'title:asc',
      'title:desc',
    ])
    .default('updatedAt:desc'),
});

export const GET: APIRoute = ({ url }) => {
  const parsed = issueQuerySchema.safeParse(Object.fromEntries(url.searchParams));

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues }, { status: 400 });
  }

  return Response.json(listIssues(parsed.data));
};
