import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatDate,
  formatCPF,
  formatPhone,
  slugify,
  truncate,
} from '../../../src/utils/formatters.js';

describe('Formatters', () => {
  describe('formatCurrency', () => {
    it('should format BRL currency correctly', () => {
      expect(formatCurrency(1234.56)).toBe('R$ 1.234,56');
    });

    it('should format USD currency', () => {
      expect(formatCurrency(1234.56, 'en-US', 'USD')).toBe('$1,234.56');
    });

    it('should handle zero', () => {
      expect(formatCurrency(0)).toBe('R$ 0,00');
    });

    it('should handle negative values', () => {
      expect(formatCurrency(-100)).toBe('-R$ 100,00');
    });
  });

  describe('formatDate', () => {
    it('should format date in pt-BR format', () => {
      const date = new Date('2024-01-15');
      expect(formatDate(date)).toBe('15/01/2024');
    });

    it('should accept string dates', () => {
      expect(formatDate('2024-01-15')).toBe('15/01/2024');
    });
  });

  describe('formatCPF', () => {
    it('should format CPF with dots and dash', () => {
      expect(formatCPF('12345678900')).toBe('123.456.789-00');
    });

    it('should handle already formatted CPF', () => {
      expect(formatCPF('123.456.789-00')).toBe('123.456.789-00');
    });
  });

  describe('formatPhone', () => {
    it('should format 11-digit phone (mobile)', () => {
      expect(formatPhone('11987654321')).toBe('(11) 98765-4321');
    });

    it('should format 10-digit phone (landline)', () => {
      expect(formatPhone('1134567890')).toBe('(11) 3456-7890');
    });
  });

  describe('slugify', () => {
    const testCases = [
      { input: 'Hello World', expected: 'hello-world' },
      { input: 'Olá Mundo', expected: 'ola-mundo' },
      { input: 'Test  Multiple   Spaces', expected: 'test-multiple-spaces' },
      { input: 'Special@#$Characters!', expected: 'specialcharacters' },
      { input: '---test---', expected: 'test' },
    ];

    testCases.forEach(({ input, expected }) => {
      it(`should convert "${input}" to "${expected}"`, () => {
        expect(slugify(input)).toBe(expected);
      });
    });
  });

  describe('truncate', () => {
    it('should truncate long text', () => {
      expect(truncate('Hello World', 8)).toBe('Hello...');
    });

    it('should not truncate short text', () => {
      expect(truncate('Hi', 10)).toBe('Hi');
    });

    it('should use custom suffix', () => {
      expect(truncate('Hello World', 8, '…')).toBe('Hello W…');
    });
  });
});
