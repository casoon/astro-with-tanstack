import type { APIRoute } from 'astro';
import { listProjects } from '../../server/repositories/projectRepository';

export const GET: APIRoute = () => Response.json(listProjects());
