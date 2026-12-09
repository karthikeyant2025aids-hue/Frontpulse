export const statusFilters = ['All', 'To do', 'Doing', 'Done'];

export function statusQueryForFilter(filter) {
  return {
    'To do': 'Pending',
    Doing: 'In Progress',
    Done: 'Completed'
  }[filter];
}
