const ORDER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);

/** Allowed workflow transitions. "Completed" is terminal. */
const ALLOWED_TRANSITIONS = Object.freeze({
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: [],
});

function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

module.exports = { ORDER_STATUSES, ALLOWED_TRANSITIONS, canTransition };
