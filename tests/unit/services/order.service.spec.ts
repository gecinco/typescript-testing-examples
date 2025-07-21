import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  OrderService,
  InsufficientStockError,
  ProductNotFoundError,
} from '../../../src/services/order.service.js';
import { createOrderData, createProductData } from '../../factories/order.factory.js';

describe('OrderService', () => {
  let service: OrderService;
  let mockOrderRepository: any;
  let mockProductRepository: any;

  beforeEach(() => {
    mockOrderRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      findByUserId: vi.fn(),
      updateStatus: vi.fn(),
    };
    mockProductRepository = {
      findById: vi.fn(),
      updateStock: vi.fn(),
    };
    service = new OrderService(mockOrderRepository, mockProductRepository);
  });

  describe('create', () => {
    it('should create order with valid items', async () => {
      // Arrange
      const product = createProductData({ id: 'prod-1', price: 100, stock: 10 });
      const userId = 'user-1';
      const items = [{ productId: 'prod-1', quantity: 2 }];

      mockProductRepository.findById.mockResolvedValue(product);
      mockOrderRepository.create.mockResolvedValue(
        createOrderData({
          userId,
          items: [{ productId: 'prod-1', quantity: 2, unitPrice: 100 }],
          total: 200,
        })
      );

      // Act
      const result = await service.create(userId, items);

      // Assert
      expect(result.total).toBe(200);
      expect(mockProductRepository.updateStock).toHaveBeenCalledWith('prod-1', -2);
    });

    it('should throw error for empty items', async () => {
      await expect(service.create('user-1', [])).rejects.toThrow('Order must have at least one item');
    });

    it('should throw ProductNotFoundError for invalid product', async () => {
      mockProductRepository.findById.mockResolvedValue(null);

      await expect(
        service.create('user-1', [{ productId: 'invalid', quantity: 1 }])
      ).rejects.toThrow(ProductNotFoundError);
    });

    it('should throw InsufficientStockError when stock is not enough', async () => {
      const product = createProductData({ id: 'prod-1', stock: 5 });
      mockProductRepository.findById.mockResolvedValue(product);

      await expect(
        service.create('user-1', [{ productId: 'prod-1', quantity: 10 }])
      ).rejects.toThrow(InsufficientStockError);
    });

    it('should calculate total correctly for multiple items', async () => {
      const products = [
        createProductData({ id: 'prod-1', price: 50, stock: 10 }),
        createProductData({ id: 'prod-2', price: 30, stock: 10 }),
      ];

      mockProductRepository.findById
        .mockResolvedValueOnce(products[0])
        .mockResolvedValueOnce(products[1]);

      mockOrderRepository.create.mockImplementation((data) => ({
        id: 'order-1',
        createdAt: new Date(),
        ...data,
      }));

      const items = [
        { productId: 'prod-1', quantity: 2 }, // 50 * 2 = 100
        { productId: 'prod-2', quantity: 3 }, // 30 * 3 = 90
      ];

      const result = await service.create('user-1', items);

      expect(result.total).toBe(190);
    });
  });

  describe('cancel', () => {
    it('should cancel pending order and restore stock', async () => {
      const order = createOrderData({
        id: 'order-1',
        status: 'pending',
        items: [{ productId: 'prod-1', quantity: 2, unitPrice: 100 }],
      });

      mockOrderRepository.findById.mockResolvedValue(order);
      mockOrderRepository.updateStatus.mockResolvedValue({ ...order, status: 'cancelled' });

      const result = await service.cancel('order-1');

      expect(result.status).toBe('cancelled');
      expect(mockProductRepository.updateStock).toHaveBeenCalledWith('prod-1', 2); // Restore stock
    });

    it('should throw error for non-existent order', async () => {
      mockOrderRepository.findById.mockResolvedValue(null);

      await expect(service.cancel('invalid')).rejects.toThrow('Order not found');
    });

    it('should throw error for shipped order', async () => {
      const order = createOrderData({ status: 'shipped' });
      mockOrderRepository.findById.mockResolvedValue(order);

      await expect(service.cancel(order.id)).rejects.toThrow('Order cannot be cancelled');
    });
  });

  describe('updateStatus', () => {
    const validTransitions = [
      { from: 'pending', to: 'confirmed', valid: true },
      { from: 'pending', to: 'cancelled', valid: true },
      { from: 'confirmed', to: 'shipped', valid: true },
      { from: 'shipped', to: 'delivered', valid: true },
      { from: 'pending', to: 'delivered', valid: false },
      { from: 'delivered', to: 'cancelled', valid: false },
      { from: 'cancelled', to: 'pending', valid: false },
    ];

    validTransitions.forEach(({ from, to, valid }) => {
      it(`should ${valid ? 'allow' : 'reject'} transition from ${from} to ${to}`, async () => {
        const order = createOrderData({ status: from as any });
        mockOrderRepository.findById.mockResolvedValue(order);
        mockOrderRepository.updateStatus.mockResolvedValue({ ...order, status: to });

        if (valid) {
          const result = await service.updateStatus(order.id, to as any);
          expect(result.status).toBe(to);
        } else {
          await expect(service.updateStatus(order.id, to as any)).rejects.toThrow(
            `Cannot transition from ${from} to ${to}`
          );
        }
      });
    });
  });

  describe('calculateTotal', () => {
    it('should calculate total correctly', () => {
      const items = [
        { productId: '1', quantity: 2, unitPrice: 50 },
        { productId: '2', quantity: 3, unitPrice: 30 },
      ];

      const total = service.calculateTotal(items);

      expect(total).toBe(190); // (2*50) + (3*30)
    });

    it('should return 0 for empty items', () => {
      expect(service.calculateTotal([])).toBe(0);
    });
  });
});
