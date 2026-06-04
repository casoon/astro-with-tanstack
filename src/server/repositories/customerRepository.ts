import customers from '../../data/customers.json';
import type { Customer, PaginatedResponse } from '../../lib/types';

export function listCustomers(): PaginatedResponse<Customer> {
  const rows = customers as Customer[];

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
