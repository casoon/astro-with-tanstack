import projects from '../../data/projects.json';
import type { PaginatedResponse, Project } from '../../lib/types';

export function listProjects(): PaginatedResponse<Project> {
  const rows = projects as Project[];

  return {
    data: rows,
    meta: {
      page: 1,
      pageSize: rows.length,
      total: rows.length,
      pageCount: 1,
    },
  };
}
