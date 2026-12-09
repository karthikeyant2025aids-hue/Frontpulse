import test from 'node:test';
import assert from 'node:assert/strict';
import { statusFilters, statusQueryForFilter } from '../src/utils/taskFilters.js';

test('status filter labels map to API statuses', () => {
  assert.deepEqual(statusFilters, ['All', 'To do', 'Doing', 'Done']);
  assert.equal(statusQueryForFilter('To do'), 'Pending');
  assert.equal(statusQueryForFilter('Doing'), 'In Progress');
  assert.equal(statusQueryForFilter('Done'), 'Completed');
  assert.equal(statusQueryForFilter('All'), undefined);
});
