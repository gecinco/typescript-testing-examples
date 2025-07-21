import { beforeAll, afterAll, afterEach, vi } from 'vitest';

// Setup global antes de todos os testes
beforeAll(() => {
  // Configura timezone consistente para testes de data
  process.env.TZ = 'UTC';
});

// Limpa mocks após cada teste
afterEach(() => {
  vi.clearAllMocks();
});

// Cleanup após todos os testes
afterAll(() => {
  vi.restoreAllMocks();
});

// Custom matchers
expect.extend({
  toBeValidUUID(received: string) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const pass = uuidRegex.test(received);
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be a valid UUID`
          : `expected ${received} to be a valid UUID`,
    };
  },

  toBeWithinRange(received: number, floor: number, ceiling: number) {
    const pass = received >= floor && received <= ceiling;
    return {
      pass,
      message: () =>
        pass
          ? `expected ${received} not to be within range ${floor} - ${ceiling}`
          : `expected ${received} to be within range ${floor} - ${ceiling}`,
    };
  },
});

// Type declarations for custom matchers
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeValidUUID(): T;
    toBeWithinRange(floor: number, ceiling: number): T;
  }
  interface AsymmetricMatchersContaining {
    toBeValidUUID(): any;
    toBeWithinRange(floor: number, ceiling: number): any;
  }
}
