import {
  FirebaseTimestamp,
  toDate,
  toFirestoreTimestamp,
  formatForAPI,
  formatForDisplay,
  now,
  fromDate,
} from './timestamp.utils';
import {
  validateNonEmpty,
  validateEmail,
  validateUrl,
  validatePositive,
  validatePercentage,
  validateScore,
  isNonEmptyString,
  isEmailString,
  isUrlString,
  isPositiveNumber,
  isPercentage,
  isScore,
} from './validation.utils';

describe('Timestamp Utils', () => {
  describe('toDate', () => {
    it('should convert Date to Date', () => {
      const date = new Date('2023-01-01T00:00:00Z');
      expect(toDate(date)).toEqual(date);
    });

    it('should convert Firestore Timestamp to Date', () => {
      const timestamp = {
        toDate: () => new Date('2023-01-01T00:00:00Z'),
        seconds: 1672531200,
        nanoseconds: 0,
      } as any;
      expect(toDate(timestamp)).toEqual(new Date('2023-01-01T00:00:00Z'));
    });

    it('should convert seconds/nanoseconds to Date', () => {
      const timestamp: FirebaseTimestamp = {
        seconds: 1672531200, // 2023-01-01T00:00:00Z
        nanoseconds: 0,
      };
      expect(toDate(timestamp)).toEqual(new Date('2023-01-01T00:00:00Z'));
    });

    it('should throw error for invalid timestamp', () => {
      expect(() => toDate('invalid' as any)).toThrow('Invalid timestamp format');
    });
  });

  describe('formatForAPI', () => {
    it('should format timestamp as ISO string', () => {
      const date = new Date('2023-01-01T00:00:00Z');
      expect(formatForAPI(date)).toBe('2023-01-01T00:00:00.000Z');
    });
  });

  describe('formatForDisplay', () => {
    it('should format timestamp for display', () => {
      const date = new Date('2024-01-01T00:00:00Z');
      const result = formatForDisplay(date, 'es-ES');
      expect(result).toContain('1');
      expect(result).toContain('2024');
    });
  });
});

describe('Validation Utils', () => {
  describe('validateNonEmpty', () => {
    it('should return branded string for valid input', () => {
      const result = validateNonEmpty('test');
      expect(result).toBe('test');
      expect(isNonEmptyString(result)).toBe(true);
    });

    it('should throw error for empty string', () => {
      expect(() => validateNonEmpty('')).toThrow('String cannot be empty');
      expect(() => validateNonEmpty('   ')).toThrow('String cannot be empty');
    });
  });

  describe('validateEmail', () => {
    it('should return branded string for valid email', () => {
      const result = validateEmail('test@example.com');
      expect(result).toBe('test@example.com');
      expect(isEmailString(result)).toBe(true);
    });

    it('should throw error for invalid email', () => {
      expect(() => validateEmail('invalid')).toThrow('Invalid email format');
    });
  });

  describe('validateUrl', () => {
    it('should return branded string for valid URL', () => {
      const result = validateUrl('https://example.com');
      expect(result).toBe('https://example.com');
      expect(isUrlString(result)).toBe(true);
    });

    it('should throw error for invalid URL', () => {
      expect(() => validateUrl('invalid')).toThrow('Invalid URL format');
    });
  });

  describe('validatePositive', () => {
    it('should return branded number for positive number', () => {
      const result = validatePositive(5);
      expect(result).toBe(5);
      expect(isPositiveNumber(result)).toBe(true);
    });

    it('should throw error for non-positive number', () => {
      expect(() => validatePositive(0)).toThrow('Number must be positive');
      expect(() => validatePositive(-1)).toThrow('Number must be positive');
    });
  });

  describe('validatePercentage', () => {
    it('should return branded number for valid percentage', () => {
      const result = validatePercentage(50);
      expect(result).toBe(50);
      expect(isPercentage(result)).toBe(true);
    });

    it('should throw error for invalid percentage', () => {
      expect(() => validatePercentage(-1)).toThrow('Percentage must be between 0 and 100');
      expect(() => validatePercentage(101)).toThrow('Percentage must be between 0 and 100');
    });
  });

  describe('validateScore', () => {
    it('should return branded number for valid score', () => {
      const result = validateScore(0.8);
      expect(result).toBe(0.8);
      expect(isScore(result)).toBe(true);
    });

    it('should throw error for invalid score', () => {
      expect(() => validateScore(-0.1)).toThrow('Score must be between 0 and 1');
      expect(() => validateScore(1.1)).toThrow('Score must be between 0 and 1');
    });
  });

  describe('Type Guards', () => {
    it('should correctly identify types', () => {
      expect(isNonEmptyString('test')).toBe(true);
      expect(isNonEmptyString('')).toBe(false);

      expect(isEmailString('test@example.com')).toBe(true);
      expect(isEmailString('invalid')).toBe(false);

      expect(isUrlString('https://example.com')).toBe(true);
      expect(isUrlString('invalid')).toBe(false);

      expect(isPositiveNumber(5)).toBe(true);
      expect(isPositiveNumber(0)).toBe(false);

      expect(isPercentage(50)).toBe(true);
      expect(isPercentage(150)).toBe(false);

      expect(isScore(0.5)).toBe(true);
      expect(isScore(1.5)).toBe(false);
    });
  });
});