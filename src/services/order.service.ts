import type { Order, OrderItem, Product } from '../types/index.js';
import { isPositiveNumber } from '../utils/validators.js';

export interface OrderRepository {
  create(data: Omit<Order, 'id' | 'createdAt'>): Promise<Order>;
  findById(id: string): Promise<Order | null>;
  findByUserId(userId: string): Promise<Order[]>;
  updateStatus(id: string, status: Order['status']): Promise<Order>;
}

export interface ProductRepository {
  findById(id: string): Promise<Product | null>;
  updateStock(id: string, quantity: number): Promise<void>;
}

export class InsufficientStockError extends Error {
  constructor(productId: string, requested: number, available: number) {
    super(`Insufficient stock for product ${productId}. Requested: ${requested}, Available: ${available}`);
    this.name = 'InsufficientStockError';
  }
}

export class ProductNotFoundError extends Error {
  constructor(productId: string) {
    super(`Product not found: ${productId}`);
    this.name = 'ProductNotFoundError';
  }
}

export class OrderService {
  constructor(
    private orderRepository: OrderRepository,
    private productRepository: ProductRepository
  ) {}

  async create(userId: string, items: Array<{ productId: string; quantity: number }>): Promise<Order> {
    if (!items.length) {
      throw new Error('Order must have at least one item');
    }

    // Valida e busca produtos
    const orderItems: OrderItem[] = [];
    let total = 0;

    for (const item of items) {
      if (!isPositiveNumber(item.quantity)) {
        throw new Error(`Invalid quantity for product ${item.productId}`);
      }

      const product = await this.productRepository.findById(item.productId);
      if (!product) {
        throw new ProductNotFoundError(item.productId);
      }

      if (product.stock < item.quantity) {
        throw new InsufficientStockError(item.productId, item.quantity, product.stock);
      }

      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
      });

      total += product.price * item.quantity;
    }

    // Cria o pedido
    const order = await this.orderRepository.create({
      userId,
      items: orderItems,
      total,
      status: 'pending',
    });

    // Atualiza estoque
    for (const item of items) {
      await this.productRepository.updateStock(item.productId, -item.quantity);
    }

    return order;
  }

  async findById(id: string): Promise<Order | null> {
    return this.orderRepository.findById(id);
  }

  async findByUserId(userId: string): Promise<Order[]> {
    return this.orderRepository.findByUserId(userId);
  }

  async cancel(id: string): Promise<Order> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new Error('Order not found');
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      throw new Error('Order cannot be cancelled');
    }

    // Devolve estoque
    for (const item of order.items) {
      await this.productRepository.updateStock(item.productId, item.quantity);
    }

    return this.orderRepository.updateStatus(id, 'cancelled');
  }

  async updateStatus(id: string, status: Order['status']): Promise<Order> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new Error('Order not found');
    }

    // Valida transições de status
    const validTransitions: Record<Order['status'], Order['status'][]> = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
    };

    if (!validTransitions[order.status].includes(status)) {
      throw new Error(`Cannot transition from ${order.status} to ${status}`);
    }

    return this.orderRepository.updateStatus(id, status);
  }

  calculateTotal(items: OrderItem[]): number {
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }
}
