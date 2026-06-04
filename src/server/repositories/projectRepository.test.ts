import { describe, expect, it } from 'vitest';
import { listProjects } from './projectRepository';

describe('projectRepository', () => {
  it('returns all seed projects with list metadata', () => {
    const result = listProjects();

    expect(result.data.map((project) => project.id)).toEqual(['project_001', 'project_002', 'project_003']);
    expect(result.meta).toEqual({
      page: 1,
      pageSize: 3,
      total: 3,
      pageCount: 1,
    });
  });
});
