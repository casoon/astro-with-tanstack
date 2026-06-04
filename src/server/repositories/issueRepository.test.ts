import { describe, expect, it } from 'vitest';
import type { Issue } from '../../lib/types';
import { filterIssues, listIssues, normalizePage, normalizePageSize, sortIssues } from './issueRepository';

const rows: Issue[] = [
  {
    id: 'issue_a',
    projectId: 'project_001',
    customerId: 'customer_001',
    type: 'bug',
    title: 'Fix checkout cache',
    description: 'Cache can return stale checkout totals.',
    status: 'open',
    priority: 'urgent',
    assignee: 'Mara Chen',
    labels: ['cache', 'checkout'],
    updatedAt: '2026-06-02T10:00:00Z',
    dueDate: '2026-06-10',
  },
  {
    id: 'issue_b',
    projectId: 'project_002',
    customerId: 'customer_002',
    type: 'feature',
    title: 'Add analytics table',
    description: 'Show campaign performance in a sortable table.',
    status: 'review',
    priority: 'medium',
    assignee: 'Jon Bell',
    labels: ['analytics', 'table'],
    updatedAt: '2026-06-03T10:00:00Z',
    dueDate: null,
  },
  {
    id: 'issue_c',
    projectId: 'project_003',
    customerId: 'customer_003',
    type: 'task',
    title: 'Write template docs',
    description: 'Document how to fork the template.',
    status: 'done',
    priority: 'low',
    assignee: 'Jana Seidel',
    labels: ['docs', 'template'],
    updatedAt: '2026-06-01T10:00:00Z',
    dueDate: '2026-06-08',
  },
];

describe('issueRepository helpers', () => {
  it('normalizes unsafe pagination input', () => {
    expect(normalizePage(-2)).toBe(1);
    expect(normalizePageSize(0)).toBe(1);
    expect(normalizePageSize(200)).toBe(50);
  });

  it('filters by search and facets together', () => {
    const result = filterIssues(rows, {
      page: 1,
      pageSize: 10,
      search: 'table',
      status: 'review',
      type: 'feature',
      priority: 'medium',
    });

    expect(result.map((issue) => issue.id)).toEqual(['issue_b']);
  });

  it('sorts by priority descending', () => {
    expect(sortIssues(rows, 'priority:desc').map((issue) => issue.id)).toEqual(['issue_a', 'issue_b', 'issue_c']);
  });

  it('sorts nullable due dates last for ascending order', () => {
    expect(sortIssues(rows, 'dueDate:asc').map((issue) => issue.id)).toEqual(['issue_c', 'issue_a', 'issue_b']);
  });
});

describe('listIssues', () => {
  it('returns paginated metadata', () => {
    const result = listIssues({ page: 2, pageSize: 10, sort: 'updatedAt:desc' });

    expect(result.data).toHaveLength(10);
    expect(result.meta).toEqual({
      page: 2,
      pageSize: 10,
      total: 120,
      pageCount: 12,
    });
  });
});
