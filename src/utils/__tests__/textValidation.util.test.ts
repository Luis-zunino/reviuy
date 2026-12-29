import { describe, expect, it, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { TextValidationIssue } from '../types';

const mockIsProfane = vi.hoisted(() => vi.fn());
const mockClean = vi.hoisted(() => vi.fn());
const mockAddWords = vi.hoisted(() => vi.fn());
const mockRemoveWords = vi.hoisted(() => vi.fn());

vi.mock('bad-words', () => ({
  Filter: function FilterMock() {
    return {
      isProfane: mockIsProfane,
      clean: mockClean,
      addWords: mockAddWords,
      removeWords: mockRemoveWords,
    };
  },
}));

import type { TextValidator } from '../textValidation.util';
import type { TextValidationResult } from '../types';

let textValidator: TextValidator;
let validateText: (text: string) => TextValidationResult;
let cleanText: (text: string) => string;

describe('TextValidator', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockIsProfane.mockReturnValue(false);
    mockClean.mockImplementation((text: string) => text);

    // Con --no-isolate el módulo puede quedar cacheado con el filtro real,
    // así que forzamos a recargarlo para que el singleton use el mock.
    vi.resetModules();
    const util = await import('../textValidation.util');
    textValidator = util.textValidator;
    validateText = util.validateText;
    cleanText = util.cleanText;
  });

  describe('validate', () => {
    it('returns valid for clean text', () => {
      const result = textValidator.validate('Hello, this is a test');

      expect(result.isValid).toBe(true);
      expect(result.issues).toEqual([]);
      expect(result.message).toBeUndefined();
    });

    it('detects profanity', () => {
      mockIsProfane.mockReturnValue(true);

      const result = textValidator.validate('some bad text');

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain(TextValidationIssue.PROFANITY);
      expect(result.message).toContain('lenguaje inapropiado');
    });

    it('detects phone numbers', () => {
      const result = textValidator.validate('Call me at 091234567');

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain(TextValidationIssue.PHONE_NUMBER);
    });

    it('detects document numbers', () => {
      const result = textValidator.validate('My ID is 1.234.567-8');

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain(TextValidationIssue.DOCUMENT_NUMBER);
    });

    it('detects multiple issues', () => {
      mockIsProfane.mockReturnValue(true);

      const result = textValidator.validate('bad 091234567');

      expect(result.isValid).toBe(false);
      expect(result.issues.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('hasProfanity', () => {
    it('delegates to filter.isProfane', () => {
      mockIsProfane.mockReturnValue(true);

      expect(textValidator.hasProfanity('bad word')).toBe(true);
      expect(mockIsProfane).toHaveBeenCalledWith('bad word');
    });
  });

  it('keeps the SQL filter word list in sync', async () => {
    const { SPANISH_BLOCKED_WORDS } = await import('../textValidation.util');
    const sql = readFileSync('supabase/migrations/001_squash_init_schema.sql', 'utf8');

    expect(sql).toContain(`'\\y(${SPANISH_BLOCKED_WORDS.join('|')})s?\\y'`);
  });

  it('blocks the plural of each word', async () => {
    const { SPANISH_BLOCKED_WORDS } = await import('../textValidation.util');

    expect(mockAddWords.mock.calls[0]).toEqual(
      expect.arrayContaining(SPANISH_BLOCKED_WORDS.map((word) => `${word}s`))
    );
  });

  it('keeps the SQL contact patterns in sync', () => {
    const sql = readFileSync('supabase/migrations/001_squash_init_schema.sql', 'utf8');

    for (const pattern of ['\\y0[\\s.-]?9([\\s.-]?\\d){7}\\y', '[\\w+-]@[\\w-]+\\.\\w']) {
      expect(sql).toContain(`p_text ~ '${pattern}'`);
    }
  });

  it.each(['099 12 34 56', '09.123.45.67', '+598 99 12 34 56', 'nombre@correo.com'])(
    'detects contact data: %s',
    (text) => {
      expect(textValidator.hasContactData(`Texto ${text} fin`)).toBe(true);
      expect(textValidator.validate(text).isValid).toBe(false);
    }
  );

  it.each([
    'Alquiler de $ 25.000 en 2024',
    'Entre 2021-2022',
    'Entre $ 25.000 - 30.000',
    'Apto 09, piso 9',
    '1234, Concha, Centro, Montevideo, 11200, Uruguay',
  ])('does not flag as contact data: %s', (text) => {
    expect(textValidator.hasContactData(text)).toBe(false);
  });

  describe('hasPhoneNumber', () => {
    it('detects uruguayan mobile numbers', () => {
      expect(textValidator.hasPhoneNumber('091234567')).toBe(true);
      expect(textValidator.hasPhoneNumber('099123456')).toBe(true);
    });

    it('gives the same result on repeated calls', () => {
      const results = [1, 2, 3].map(() => textValidator.hasPhoneNumber('Llamame al 091234567'));

      expect(results).toEqual([true, true, true]);
    });

    it('detects international format', () => {
      expect(textValidator.hasPhoneNumber('+598 91234567')).toBe(true);
    });

    it('returns false for clean text', () => {
      expect(textValidator.hasPhoneNumber('Hello world')).toBe(false);
    });
  });

  describe('hasDocumentNumber', () => {
    it('detects uruguayan ID format', () => {
      expect(textValidator.hasDocumentNumber('1.234.567-8')).toBe(true);
    });

    it('detects plain number IDs', () => {
      expect(textValidator.hasDocumentNumber('12345678')).toBe(true);
    });

    it('detects passport format', () => {
      expect(textValidator.hasDocumentNumber('AA123456')).toBe(true);
    });

    it('returns false for short numbers', () => {
      expect(textValidator.hasDocumentNumber('123')).toBe(false);
    });
  });

  describe('clean', () => {
    it('delegates to filter.clean', () => {
      mockClean.mockReturnValue('****');

      expect(textValidator.clean('bad word')).toBe('****');
      expect(mockClean).toHaveBeenCalledWith('bad word');
    });
  });

  describe('addWords', () => {
    it('delegates to filter.addWords', () => {
      textValidator.addWords('custom1', 'custom2');

      expect(mockAddWords).toHaveBeenCalledWith('custom1', 'custom2');
    });
  });

  describe('removeWords', () => {
    it('delegates to filter.removeWords', () => {
      textValidator.removeWords('badword1');

      expect(mockRemoveWords).toHaveBeenCalledWith('badword1');
    });
  });
});

describe('validateText helper', () => {
  it.each(['Llamar al 099123456', 'Cédula 1.234.567-8'])(
    'da el mismo resultado al validar varias veces "%s"',
    (text) => {
      const results = Array.from({ length: 6 }, () => validateText(text).isValid);

      expect(results).toEqual(Array(6).fill(false));
    }
  );

  it('delegates to textValidator.validate', () => {
    const result = validateText('test');

    expect(result).toBeDefined();
    expect(result.isValid).toBeDefined();
  });
});

describe('cleanText helper', () => {
  it('delegates to textValidator.clean', () => {
    mockClean.mockReturnValue('****');

    expect(cleanText('bad')).toBe('****');
  });
});
