import { describe, expect, it } from 'vitest';
import { GET, issueQuerySchema } from './issues.json';

describe('issueQuerySchema', () => {
  it('coerces valid query params and applies defaults', () => {
    const result = issueQuerySchema.parse({
      page: '2',
      pageSize: '5',
      status: 'open',
    });

    expect(result).toMatchObject({
      page: 2,
      pageSize: 5,
      status: 'open',
      type: 'all',
      priority: 'all',
      sort: 'updatedAt:desc',
    });
  });

  it('rejects unsupported sort keys', () => {
    const result = issueQuerySchema.safeParse({
      sort: 'unknown:desc',
    });

    expect(result.success).toBe(false);
  });
});

describe('GET /api/issues.json', () => {
  it('returns filtered paginated issue data', async () => {
    const response = await GET({
      url: new URL('http://localhost/api/issues.json?page=1&pageSize=5&status=open&type=bug&priority=low'),
    } as Parameters<typeof GET>[0]);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.meta).toMatchObject({
      page: 1,
      pageSize: 5,
      total: 3,
      pageCount: 1,
    });
    expect(body.data.every((issue: { status: string; type: string; priority: string }) => issue.status === 'open' && issue.type === 'bug' && issue.priority === 'low')).toBe(true);
  });

  it('returns 400 for invalid query params', async () => {
    const response = await GET({
      url: new URL('http://localhost/api/issues.json?page=0'),
    } as Parameters<typeof GET>[0]);

    expect(response.status).toBe(400);
  });
});
