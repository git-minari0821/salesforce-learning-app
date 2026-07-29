const attempts = new Map<string, number[]>();
const tutorAttempts = new Map<string, number[]>();
const billingAttempts = new Map<string, number[]>();
const contactAttempts = new Map<string, number[]>();

function checkLimit(
  store: Map<string, number[]>,
  key: string,
  limit: number,
  now: number,
) {
  const windowMs = 10 * 60 * 1000;
  const current = (store.get(key) ?? []).filter(
    (time) => now - time < windowMs,
  );
  if (current.length >= limit)
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((windowMs - (now - current[0])) / 1000),
    };
  current.push(now);
  store.set(key, current);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkGenerationRateLimit(key: string, now = Date.now()) {
  return checkLimit(attempts, key, 5, now);
}

export function checkTutorRateLimit(key: string, now = Date.now()) {
  return checkLimit(tutorAttempts, key, 10, now);
}

export function resetTutorRateLimit() {
  tutorAttempts.clear();
}

export function resetGenerationRateLimit() {
  attempts.clear();
}

export function checkBillingRateLimit(key: string, now = Date.now()) {
  return checkLimit(billingAttempts, key, 5, now);
}

export function resetBillingRateLimit() {
  billingAttempts.clear();
}

export function checkContactRateLimit(key: string, now = Date.now()) {
  return checkLimit(contactAttempts, key, 5, now);
}

export function resetContactRateLimit() {
  contactAttempts.clear();
}
