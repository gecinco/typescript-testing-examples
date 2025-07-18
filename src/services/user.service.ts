import bcrypt from 'bcryptjs';
import type { User, CreateUserInput, UpdateUserInput } from '../types/index.js';
import { isValidEmail, isValidPassword } from '../utils/validators.js';

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User>;
  update(id: string, data: Partial<User>): Promise<User>;
  delete(id: string): Promise<void>;
}

export class UserService {
  constructor(private repository: UserRepository) {}

  async create(input: CreateUserInput): Promise<Omit<User, 'password'>> {
    // Validações
    if (!isValidEmail(input.email)) {
      throw new Error('Invalid email format');
    }

    if (!isValidPassword(input.password)) {
      throw new Error('Password must be at least 8 characters with uppercase, lowercase and number');
    }

    // Verifica se email já existe
    const existingUser = await this.repository.findByEmail(input.email);
    if (existingUser) {
      throw new Error('Email already exists');
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(input.password, 10);

    // Cria o usuário
    const user = await this.repository.create({
      email: input.email,
      name: input.name,
      password: hashedPassword,
    });

    // Retorna sem a senha
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async findById(id: string): Promise<Omit<User, 'password'> | null> {
    const user = await this.repository.findById(id);
    if (!user) return null;

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async update(id: string, input: UpdateUserInput): Promise<Omit<User, 'password'>> {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }

    const updateData: Partial<User> = {};

    if (input.email) {
      if (!isValidEmail(input.email)) {
        throw new Error('Invalid email format');
      }

      const existingUser = await this.repository.findByEmail(input.email);
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email already exists');
      }

      updateData.email = input.email;
    }

    if (input.name) {
      updateData.name = input.name;
    }

    if (input.password) {
      if (!isValidPassword(input.password)) {
        throw new Error('Password must be at least 8 characters with uppercase, lowercase and number');
      }
      updateData.password = await bcrypt.hash(input.password, 10);
    }

    const updatedUser = await this.repository.update(id, updateData);

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }

  async delete(id: string): Promise<void> {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }

    await this.repository.delete(id);
  }

  async validateCredentials(email: string, password: string): Promise<Omit<User, 'password'> | null> {
    const user = await this.repository.findByEmail(email);
    if (!user) return null;

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) return null;

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}
