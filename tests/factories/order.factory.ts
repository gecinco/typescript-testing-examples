import { faker } from '@faker-js/faker';
import type { Order, OrderItem, Product } from '../../src/types/index.js';

export function createProductData(overrides: Partial<Product> = {}): Product {
  return {
    id: faker.string.uuid(),
    name: faker.commerce.productName(),
    price: parseFloat(faker.commerce.price({ min: 10, max: 1000 })),
    stock: faker.number.int({ min: 1, max: 100 }),
    ...overrides,
  };
}

export function createOrderItemData(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    productId: faker.string.uuid(),
    quantity: faker.number.int({ min: 1, max: 5 }),
    unitPrice: parseFloat(faker.commerce.price({ min: 10, max: 100 })),
    ...overrides,
  };
}

export function createOrderData(overrides: Partial<Order> = {}): Order {
  const items = overrides.items || [createOrderItemData(), createOrderItemData()];
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return {
    id: faker.string.uuid(),
    userId: faker.string.uuid(),
    items,
    total,
    status: 'pending',
    createdAt: faker.date.recent(),
    ...overrides,
  };
}

export function createManyProducts(count: number, overrides: Partial<Product> = {}): Product[] {
  return Array.from({ length: count }, () => createProductData(overrides));
}
