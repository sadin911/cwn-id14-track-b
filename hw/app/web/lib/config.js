export const cfg = {
  mode: process.env.AI_MODE || 'mock',
  baseUrl: process.env.AI_BASE_URL || 'http://nginx:8080',
  apiKey: process.env.AI_API_KEY || 'hw-mock-key',
  testApi: process.env.ENABLE_TEST_API === '1',
  testKey: process.env.TEST_KEY || 'hw-test-key',
  bug: process.env.BUG_MODE === '1',
  tag: process.env.STUDENT_TAG || 'hw-14b-xijki3',
  commit: (process.env.GIT_COMMIT || 'dev').slice(0, 7),
  instanceId: process.env.VAST_INSTANCE_ID || '',
  dbUrl: process.env.DATABASE_URL || 'postgres://hw:hw@db:5432/hw',
  // Session secret is supplied by deployment or persisted by the database layer.
  // Never fall back to a source-controlled signing key.
  secret: process.env.SESSION_SECRET || '',
  password: process.env.SEED_PASSWORD || (process.env.AI_MODE === 'gpu' ? '' : 'Hw-test-pass'),
  timeoutMs: 60000,
  workers: 8,
};
