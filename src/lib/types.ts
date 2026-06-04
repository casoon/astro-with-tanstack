export type IssueStatus = 'open' | 'in_progress' | 'review' | 'done' | 'blocked';
export type IssueType = 'bug' | 'feature' | 'task' | 'change-request';
export type IssuePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Customer {
  id: string;
  name: string;
  industry: string;
  status: 'active' | 'paused' | 'archived';
}

export interface Project {
  id: string;
  customerId: string;
  name: string;
  status: 'planning' | 'active' | 'review' | 'done' | 'paused';
  health: 'good' | 'warning' | 'critical';
}

export interface Issue {
  id: string;
  projectId: string;
  customerId: string;
  type: IssueType;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  assignee: string;
  labels: string[];
  updatedAt: string;
  dueDate: string | null;
}

export interface IssueQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: IssueStatus | 'all';
  type?: IssueType | 'all';
  priority?: IssuePriority | 'all';
  sort?:
    | 'updatedAt:desc'
    | 'updatedAt:asc'
    | 'priority:desc'
    | 'priority:asc'
    | 'dueDate:asc'
    | 'dueDate:desc'
    | 'title:asc'
    | 'title:desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
  };
}
