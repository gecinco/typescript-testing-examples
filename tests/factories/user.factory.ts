import { faker } from '@faker-js/faker';
import type { User, CreateUserInput } from '../../src/types/index.js';

/**
 * Factory para criar dados de usuário
 * Gera dados aleatórios mas consistentes para testes
 */
export function createUserData(overrides: Partial<User> = {}): User {
  return {
    id: faker.string.uuid(),
    email: faker.internet.email().toLowerCase(),
    name: faker.person.fullName(),
    password: faker.internet.password({ length: 12, memorable: false, prefix: 'Aa1' }),
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent(),
    ...overrides,
  };
}

export function createUserInput(overrides: Partial<CreateUserInput> = {}): CreateUserInput {
  return {
    email: faker.internet.email().toLowerCase(),
    name: faker.person.fullName(),
    password: 'ValidPass123!',
    ...overrides,
  };
}

/**
 * Cria múltiplos usuários
 */
export function createManyUsers(count: number, overrides: Partial<User> = {}): User[] {
  return Array.from({ length: count }, () => createUserData(overrides));
}
