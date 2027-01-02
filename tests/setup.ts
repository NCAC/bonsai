/**
 * Global setup of the Jest tests
 *
 * Run before each test suite: it prepares the global test environment.
 */

import { jest } from "@jest/globals";

// Global timeouts
jest.setTimeout(30000);

// Mocks reset between two tests
beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

// Environment of the asynchronous tests
process.env.NODE_ENV = "test";

// Silence the Node.js warnings that do not matter in tests
const originalConsoleWarn = console.warn;
console.warn = (...args: any[]) => {
  // Filter some warnings specific to tests
  if (args[0]?.includes?.("punycode") || args[0]?.includes?.("DEP0040")) {
    return;
  }
  originalConsoleWarn.apply(console, args);
};

// Global helper of the tests
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeTypeOf(type: string): R;
    }
  }
}

// Custom matcher that checks a type
expect.extend({
  toBeTypeOf(received: any, expectedType: string) {
    const actualType = typeof received;
    const pass = actualType === expectedType;

    if (pass) {
      return {
        message: () => `Expected ${received} not to be of type ${expectedType}`,
        pass: true
      };
    } else {
      return {
        message: () =>
          `Expected ${received} to be of type ${expectedType}, but received ${actualType}`,
        pass: false
      };
    }
  }
});
