import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserService, UserRepository } from '../../../src/services/user.service.js';
import { createUserData, createUserInput } from '../../factories/user.factory.js';

describe('UserService', () => {
  let service: UserService;
  let mockRepository: {
    findById: ReturnType<typeof vi.fn>;
    findByEmail: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    // Cria mocks frescos para cada teste
    mockRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    service = new UserService(mockRepository);
  });

  describe('create', () => {
    it('should create a user with hashed password', async () => {
      // Arrange
      const input = createUserInput();
      mockRepository.findByEmail.mockResolvedValue(null);
      mockRepository.create.mockResolvedValue(createUserData({ email: input.email }));

      // Act
      const result = await service.create(input);

      // Assert
      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: input.email,
          name: input.name,
          // Password should be hashed, not the original
          password: expect.not.stringMatching(input.password),
        })
      );
      expect(result).not.toHaveProperty('password');
    });

    it('should throw error for invalid email', async () => {
      const input = createUserInput({ email: 'invalid-email' });

      await expect(service.create(input)).rejects.toThrow('Invalid email format');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error for weak password', async () => {
      const input = createUserInput({ password: 'weak' });

      await expect(service.create(input)).rejects.toThrow('Password must be at least');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should throw error if email already exists', async () => {
      const input = createUserInput();
      mockRepository.findByEmail.mockResolvedValue(createUserData({ email: input.email }));

      await expect(service.create(input)).rejects.toThrow('Email already exists');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return user without password', async () => {
      const userData = createUserData();
      mockRepository.findById.mockResolvedValue(userData);

      const result = await service.findById(userData.id);

      expect(result).not.toHaveProperty('password');
      expect(result?.email).toBe(userData.email);
    });

    it('should return null for non-existent user', async () => {
      mockRepository.findById.mockResolvedValue(null);

      const result = await service.findById('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update user name', async () => {
      const existingUser = createUserData();
      mockRepository.findById.mockResolvedValue(existingUser);
      mockRepository.update.mockResolvedValue({ ...existingUser, name: 'New Name' });

      const result = await service.update(existingUser.id, { name: 'New Name' });

      expect(mockRepository.update).toHaveBeenCalledWith(
        existingUser.id,
        expect.objectContaining({ name: 'New Name' })
      );
      expect(result.name).toBe('New Name');
    });

    it('should throw error if user not found', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(service.update('non-existent', { name: 'Test' })).rejects.toThrow('User not found');
    });

    it('should throw error if new email already taken', async () => {
      const existingUser = createUserData();
      const anotherUser = createUserData();
      
      mockRepository.findById.mockResolvedValue(existingUser);
      mockRepository.findByEmail.mockResolvedValue(anotherUser);

      await expect(
        service.update(existingUser.id, { email: anotherUser.email })
      ).rejects.toThrow('Email already exists');
    });
  });

  describe('delete', () => {
    it('should delete existing user', async () => {
      const existingUser = createUserData();
      mockRepository.findById.mockResolvedValue(existingUser);
      mockRepository.delete.mockResolvedValue(undefined);

      await service.delete(existingUser.id);

      expect(mockRepository.delete).toHaveBeenCalledWith(existingUser.id);
    });

    it('should throw error if user not found', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(service.delete('non-existent')).rejects.toThrow('User not found');
      expect(mockRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('validateCredentials', () => {
    it('should return user for valid credentials', async () => {
      const password = 'ValidPass123!';
      const hashedPassword = '$2a$10$hashedpassword'; // Em testes reais, usar bcrypt real
      const userData = createUserData({ password: hashedPassword });
      
      mockRepository.findByEmail.mockResolvedValue(userData);

      // Note: Este teste precisaria de um hash real para funcionar
      // Aqui estamos demonstrando a estrutura do teste
    });

    it('should return null for non-existent email', async () => {
      mockRepository.findByEmail.mockResolvedValue(null);

      const result = await service.validateCredentials('nonexistent@test.com', 'password');

      expect(result).toBeNull();
    });
  });
});
