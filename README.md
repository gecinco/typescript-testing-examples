# Testing order and user workflows with TypeScript and Vitest

Can a shipped order be cancelled? Does cancelling a pending order restore stock? What happens when two users try to register the same email? These tests use business rules to show where unit tests add value.

## Start with a test

| Example | What it covers |
| --- | --- |
| [Order service](tests/unit/services/order.service.spec.ts) | Stock checks, totals, cancellation and allowed status transitions |
| [User service](tests/unit/services/user.service.spec.ts) | Validation, duplicate emails, credentials and returned user fields |
| [Validators](tests/unit/utils/validators.spec.ts) and [formatters](tests/unit/utils/formatters.spec.ts) | Smaller functions and edge cases |
| [Order](tests/factories/order.factory.ts) and [user](tests/factories/user.factory.ts) factories | Reusable test data |

## Run the checked-in tests

From the repository root with Node.js and npm installed, run one spec first, then the suite.

~~~sh
npm install
npx vitest run tests/unit/services/order.service.spec.ts
npx vitest run
npx vitest run --coverage
~~~

The [Vitest configuration](vitest.config.ts) loads [shared setup](tests/setup.ts) and discovers spec files under tests. Use the default configuration for the unit tests. The separate unit, integration and end-to-end config files referenced by package scripts are absent, as is the k6 performance script.

## Reading coverage

The configured thresholds are **80%** for statements, functions and lines, and **75%** for branches. Run coverage locally to see measured values for your checkout. Coverage alone cannot tell you whether an invalid order transition was rejected for the right reason.

## Testing patterns illustrated

The following snippets are teaching examples. The linked specs above are the source of truth for runnable cases.

### AAA Pattern (Arrange-Act-Assert)

```typescript
describe('UserService', () => {
  it('should create a user with hashed password', async () => {
    // Arrange - prepare data and mocks
    const input = { email: 'test@test.com', password: '123456' };
    const mockRepo = { create: vi.fn().mockResolvedValue({ id: '1', ...input }) };
    const service = new UserService(mockRepo);
    
    // Act - execute the action
    const result = await service.create(input);
    
    // Assert - verify the result
    expect(result.id).toBe('1');
    expect(mockRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: input.email })
    );
  });
});
```

### Given-When-Then (BDD Style)

```typescript
describe('Order Creation', () => {
  describe('given a valid cart with items', () => {
    describe('when creating an order', () => {
      it('then should calculate total correctly', async () => {
        // ...
      });
      
      it('then should reduce product stock', async () => {
        // ...
      });
    });
  });
  
  describe('given insufficient stock', () => {
    describe('when creating an order', () => {
      it('then should throw InsufficientStockError', async () => {
        // ...
      });
    });
  });
});
```

### Table-Driven Tests

```typescript
describe('Validators', () => {
  describe('isValidEmail', () => {
    const testCases = [
      { input: 'test@test.com', expected: true, description: 'valid email' },
      { input: 'invalid', expected: false, description: 'no @ symbol' },
      { input: 'test@', expected: false, description: 'no domain' },
      { input: '@test.com', expected: false, description: 'no local part' },
      { input: '', expected: false, description: 'empty string' },
    ];
    
    testCases.forEach(({ input, expected, description }) => {
      it(`should return ${expected} for ${description}`, () => {
        expect(isValidEmail(input)).toBe(expected);
      });
    });
  });
});
```

## Best Practices Demonstrated

### 1. Test Factories

```typescript
// tests/factories/user.factory.ts
import { faker } from '@faker-js/faker';

export const createUserData = (overrides = {}) => ({
  id: faker.string.uuid(),
  email: faker.internet.email(),
  name: faker.person.fullName(),
  createdAt: faker.date.past(),
  ...overrides,
});

// Usage
const user = createUserData({ email: 'specific@email.com' });
```

### 2. Custom Matchers

```typescript
// tests/matchers/index.ts
expect.extend({
  toBeValidUUID(received) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const pass = uuidRegex.test(received);
    return {
      pass,
      message: () => `expected ${received} to be a valid UUID`,
    };
  },
});

// Usage
expect(user.id).toBeValidUUID();
```

### 3. Organized Test Hooks

```typescript
describe('UserService', () => {
  let service: UserService;
  let mockRepo: MockedRepository;
  
  // Runs ONCE before all tests
  beforeAll(async () => {
    await setupTestDatabase();
  });
  
  // Runs BEFORE each test
  beforeEach(() => {
    mockRepo = createMockRepository();
    service = new UserService(mockRepo);
  });
  
  // Runs AFTER each test
  afterEach(() => {
    vi.clearAllMocks();
  });
  
  // Runs ONCE after all tests
  afterAll(async () => {
    await teardownTestDatabase();
  });
});
```

## Test Examples

### Unit Test with Mock

```typescript
// tests/unit/services/user.service.spec.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserService } from '@/services/user.service';

describe('UserService', () => {
  let service: UserService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      findByEmail: vi.fn(),
      create: vi.fn(),
    };
    service = new UserService(mockRepository);
  });

  describe('create', () => {
    it('should hash password before saving', async () => {
      mockRepository.findByEmail.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue({ id: '1' });

      await service.create({
        email: 'test@test.com',
        password: 'plaintext',
      });

      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          password: expect.not.stringMatching('plaintext'),
        })
      );
    });

    it('should throw if email already exists', async () => {
      mockRepository.findByEmail.mockResolvedValue({ id: '1' });

      await expect(
        service.create({ email: 'existing@test.com', password: '123' })
      ).rejects.toThrow('Email already exists');
    });
  });
});
```

### E2E Test with Supertest

```typescript
// tests/e2e/auth.e2e.spec.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '@/app';

describe('Auth E2E', () => {
  describe('POST /auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: 'newuser@test.com',
          password: 'Password123!',
          name: 'Test User',
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        user: {
          email: 'newuser@test.com',
          name: 'Test User',
        },
        token: expect.any(String),
      });
    });

    it('should return 400 for invalid email', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Password123!',
          name: 'Test User',
        });

      expect(response.status).toBe(400);
      expect(response.body.errors).toContainEqual(
        expect.objectContaining({ field: 'email' })
      );
    });
  });
});
```

## Learnings

1. **Tests are documentation** - A good test explains what the code should do
2. **Mock in moderation** - Too many mocks can hide integration bugs
3. **Test behavior, not implementation** - Avoid testing internal details
4. **Slow tests don't run** - Keep the suite fast
5. **Flaky tests destroy confidence** - Fix or delete immediately

## Resources Used

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [MSW - Mock Service Worker](https://mswjs.io/)
- [Testing JavaScript by Kent C. Dodds](https://testingjavascript.com/)

## License

MIT

---

"Code without tests is legacy code" - Michael Feathers
