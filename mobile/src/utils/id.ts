/** Unique enough for idempotency keys (scoped per user on the server). */
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
