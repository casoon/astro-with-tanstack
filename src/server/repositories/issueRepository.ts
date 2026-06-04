import issues from '../../data/issues.json';
import type { Issue, IssuePriority, IssueQuery, PaginatedResponse } from '../../lib/types';

const priorityWeight: Record<IssuePriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function listIssues(query: IssueQuery): PaginatedResponse<Issue> {
  const page = normalizePage(query.page);
  const pageSize = normalizePageSize(query.pageSize);
  const rows = sortIssues(filterIssues(issues as Issue[], query), query.sort);

  const total = rows.length;
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);
  const start = (page - 1) * pageSize;

  return {
    data: rows.slice(start, start + pageSize),
    meta: {
      page,
      pageSize,
      total,
      pageCount,
    },
  };
}

export function filterIssues(rows: Issue[], query: IssueQuery): Issue[] {
  return rows.filter((issue) => matchesSearch(issue, query.search) && matchesFacets(issue, query));
}

export function sortIssues(rows: Issue[], sort = 'updatedAt:desc'): Issue[] {
  return [...rows].sort((a, b) => compareIssues(a, b, sort));
}

export function normalizePage(page: number): number {
  return Number.isFinite(page) ? Math.max(page, 1) : 1;
}

export function normalizePageSize(pageSize: number): number {
  return Number.isFinite(pageSize) ? Math.min(Math.max(pageSize, 1), 50) : 10;
}

function matchesSearch(issue: Issue, search?: string) {
  const normalizedSearch = search?.trim().toLowerCase();
  if (!normalizedSearch) return true;

  return getSearchText(issue).includes(normalizedSearch);
}

function matchesFacets(issue: Issue, query: IssueQuery) {
  return (
    (!query.status || query.status === 'all' || issue.status === query.status) &&
    (!query.type || query.type === 'all' || issue.type === query.type) &&
    (!query.priority || query.priority === 'all' || issue.priority === query.priority)
  );
}

function getSearchText(issue: Issue) {
  return [issue.title, issue.description, issue.assignee, issue.labels.join(' ')].join(' ').toLowerCase();
}

function compareIssues(a: Issue, b: Issue, sort: string) {
  const [field, direction] = sort.split(':');
  const multiplier = direction === 'asc' ? 1 : -1;

  if (field === 'priority') {
    return (priorityWeight[a.priority] - priorityWeight[b.priority]) * multiplier;
  }

  if (field === 'dueDate') {
    return compareNullableDate(a.dueDate, b.dueDate, direction);
  }

  if (field === 'title') {
    return a.title.localeCompare(b.title) * multiplier;
  }

  return a.updatedAt.localeCompare(b.updatedAt) * multiplier;
}

function compareNullableDate(a: string | null, b: string | null, direction: string) {
  const emptyValue = direction === 'asc' ? '9999-12-31' : '0000-01-01';
  return (a ?? emptyValue).localeCompare(b ?? emptyValue) * (direction === 'asc' ? 1 : -1);
}
