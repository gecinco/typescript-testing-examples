import { describe, it, expect } from 'vitest';
import {
  isValidEmail,
  isValidPassword,
  isValidUUID,
  isPositiveNumber,
  isValidCPF,
} from '../../../src/utils/validators.js';

describe('Validators', () => {
  describe('isValidEmail', () => {
    // Table-driven tests - fácil adicionar novos casos
    const validEmails = [
      'test@example.com',
      'user.name@domain.com',
      'user+tag@example.org',
      'test@sub.domain.com',
    ];

    const invalidEmails = [
      '',
      'invalid',
      'test@',
      '@domain.com',
      'test@domain',
      'test @domain.com',
      null as any,
      undefined as any,
      123 as any,
    ];

    validEmails.forEach((email) => {
      it(`should return true for valid email: ${email}`, () => {
        expect(isValidEmail(email)).toBe(true);
      });
    });

    invalidEmails.forEach((email) => {
      it(`should return false for invalid email: ${String(email)}`, () => {
        expect(isValidEmail(email)).toBe(false);
      });
    });
  });

  describe('isValidPassword', () => {
    const testCases = [
      { input: 'ValidPass1', expected: true, description: 'valid password' },
      { input: 'Ab1defgh', expected: true, description: 'minimum valid password' },
      { input: 'short1A', expected: false, description: 'too short' },
      { input: 'alllowercase1', expected: false, description: 'no uppercase' },
      { input: 'ALLUPPERCASE1', expected: false, description: 'no lowercase' },
      { input: 'NoNumbers', expected: false, description: 'no numbers' },
      { input: '', expected: false, description: 'empty string' },
      { input: null as any, expected: false, description: 'null' },
    ];

    testCases.forEach(({ input, expected, description }) => {
      it(`should return ${expected} for ${description}`, () => {
        expect(isValidPassword(input)).toBe(expected);
      });
    });
  });

  describe('isValidUUID', () => {
    it('should return true for valid UUID v4', () => {
      expect(isValidUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    });

    it('should return false for invalid UUID', () => {
      expect(isValidUUID('invalid-uuid')).toBe(false);
      expect(isValidUUID('550e8400-e29b-11d4-a716-446655440000')).toBe(false); // v1, not v4
      expect(isValidUUID('')).toBe(false);
    });
  });

  describe('isPositiveNumber', () => {
    it('should return true for positive numbers', () => {
      expect(isPositiveNumber(1)).toBe(true);
      expect(isPositiveNumber(0.1)).toBe(true);
      expect(isPositiveNumber(1000000)).toBe(true);
    });

    it('should return false for non-positive numbers', () => {
      expect(isPositiveNumber(0)).toBe(false);
      expect(isPositiveNumber(-1)).toBe(false);
      expect(isPositiveNumber(NaN)).toBe(false);
    });

    it('should return false for non-numbers', () => {
      expect(isPositiveNumber('1' as any)).toBe(false);
      expect(isPositiveNumber(null as any)).toBe(false);
      expect(isPositiveNumber(undefined as any)).toBe(false);
    });
  });

  describe('isValidCPF', () => {
    const validCPFs = [
      '529.982.247-25',
      '52998224725',
      '111.444.777-35',
    ];

    const invalidCPFs = [
      '111.111.111-11', // todos iguais
      '123.456.789-00', // dígitos inválidos
      '123456789', // muito curto
      '12345678901234', // muito longo
      '',
      null as any,
    ];

    validCPFs.forEach((cpf) => {
      it(`should return true for valid CPF: ${cpf}`, () => {
        expect(isValidCPF(cpf)).toBe(true);
      });
    });

    invalidCPFs.forEach((cpf) => {
      it(`should return false for invalid CPF: ${String(cpf)}`, () => {
        expect(isValidCPF(cpf)).toBe(false);
      });
    });
  });
});
