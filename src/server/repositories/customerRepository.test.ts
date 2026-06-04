import { describe, expect, it } from 'vitest';
import { listCustomers } from './customerRepository';

describe('customerRepository', () => {
  it('returns all seed customers with list metadata', () => {
    const result = listCustomers();

    expect(result.data.map((customer) => customer.id)).toEqual(['customer_001', 'customer_002', 'customer_003']);
    expect(result.meta).toEqual({
      page: 1,
      pageSize: 3,
      total: 3,
      pageCount: 1,
    });
  });
});
