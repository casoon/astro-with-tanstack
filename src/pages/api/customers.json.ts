import type { APIRoute } from 'astro';
import { listCustomers } from '../../server/repositories/customerRepository';

export const GET: APIRoute = () => Response.json(listCustomers());
