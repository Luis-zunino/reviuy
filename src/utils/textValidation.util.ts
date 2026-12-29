import { Filter } from 'bad-words';
import { TextValidationIssue } from './types';
import type { TextValidationResult } from './types';

/**
 * En singular: el plural con "s" también se bloquea. Repetida en la función SQL
 * text_validation_error: si cambia, actualizar ambas.
 */
export const SPANISH_BLOCKED_WORDS = [
  'puta',
  'puto',
  'mierda',
  'carajo',
  'boludo',
  'boluda',
  'pelotudo',
  'concha',
  'verga',
  'choto',
  'pija',
  'sorete',
  'boba',
  'bobo',
  'pelotuda',
];

/**
 * Valida si el texto contiene malas palabras, teléfonos, documentos o correos.
 * Los patrones están repetidos en la función SQL contact_data_error.
 */
export class TextValidator {
  private readonly filter: Filter;

  // Sin flag g: con g, RegExp.test() recuerda la posición entre llamadas y una
  // instancia compartida deja pasar un texto de cada dos.
  // Regex para detectar números telefónicos uruguayos y formatos internacionales
  private readonly phonePatterns = [
    /\b0?9\d{7,8}\b/, // Celulares uruguayos: 091234567, 99123456
    /\b0?[2-4]\d{6,7}\b/, // Teléfonos fijos uruguayos: 24001234, 29001234
    /\b0[\s.-]?9(?:[\s.-]?\d){7}\b/, // Celulares con separadores: 099 12 34 56, 09.123.45.67
    /\+?598(?:[\s.-]?\d){8,9}\b/, // Formato internacional Uruguay: +598 91234567, +598 99 12 34 56
    /\(\d{2,4}\)\s?\d{3,4}[-\s]?\d{4}/, // Formato con paréntesis: (091) 234-5678
    /\d{3}[-\s]?\d{3}[-\s]?\d{3,4}/, // Formato con guiones: 091-234-567
  ];

  // Regex para detectar documentos uruguayos (cédula, pasaporte)
  private readonly documentPatterns = [
    /\b\d\.\d{3}\.\d{3}-\d\b/, // Cédula uruguaya: 1.234.567-8
    /\b\d{7,8}\b/, // Cédula sin formato: 1234567 o 12345678
    /\b[A-Z]{2}\d{6,7}\b/, // Pasaporte: AA123456
  ];

  private readonly emailPattern = /[\w+-]@[\w-]+\.\w/;

  constructor() {
    this.filter = new Filter();

    // Agregar palabras personalizadas en español si es necesario
    this.filter.addWords(...SPANISH_BLOCKED_WORDS.flatMap((word) => [word, `${word}s`]));
  }

  /**
   * Valida el texto completo
   */
  validate(text: string): TextValidationResult {
    const issues: TextValidationIssue[] = [];
    const messages: string[] = [];

    // Verificar malas palabras
    if (this.hasProfanity(text)) {
      issues.push(TextValidationIssue.PROFANITY);
      messages.push('El texto contiene lenguaje inapropiado');
    }

    // Verificar números telefónicos
    if (this.hasPhoneNumber(text)) {
      issues.push(TextValidationIssue.PHONE_NUMBER);
      messages.push('El texto contiene números telefónicos');
    }

    // Verificar documentos
    if (this.hasDocumentNumber(text)) {
      issues.push(TextValidationIssue.DOCUMENT_NUMBER);
      messages.push('El texto contiene números de documento');
    }

    // Verificar correos electrónicos
    if (this.hasEmail(text)) {
      issues.push(TextValidationIssue.EMAIL);
      messages.push('El texto contiene correos electrónicos');
    }

    return {
      isValid: issues.length === 0,
      issues,
      message: messages.length > 0 ? messages.join(', ') : undefined,
    };
  }

  /**
   * Verifica si contiene malas palabras
   */
  hasProfanity(text: string): boolean {
    return this.filter.isProfane(text);
  }

  /**
   * Verifica si contiene números telefónicos
   */
  hasPhoneNumber(text: string): boolean {
    return this.phonePatterns.some((pattern) => pattern.test(text));
  }

  /**
   * Verifica si contiene números de documento
   */
  hasDocumentNumber(text: string): boolean {
    return this.documentPatterns.some((pattern) => pattern.test(text));
  }

  /**
   * Verifica si contiene correos electrónicos
   */
  hasEmail(text: string): boolean {
    return this.emailPattern.test(text);
  }

  /**
   * Verifica si contiene teléfonos, documentos o correos
   */
  hasContactData(text: string): boolean {
    return this.hasPhoneNumber(text) || this.hasDocumentNumber(text) || this.hasEmail(text);
  }

  /**
   * Limpia el texto censurando las malas palabras
   */
  clean(text: string): string {
    return this.filter.clean(text);
  }

  /**
   * Agrega palabras personalizadas al filtro
   */
  addWords(...words: string[]): void {
    this.filter.addWords(...words);
  }

  /**
   * Remueve palabras del filtro (por si alguna palabra está mal marcada)
   */
  removeWords(...words: string[]): void {
    this.filter.removeWords(...words);
  }
}

// Instancia singleton para usar en toda la app
export const textValidator = new TextValidator();

/**
 * Función helper para validar texto rápidamente
 */
export const validateText = (text: string): TextValidationResult => {
  return textValidator.validate(text);
};

/**
 * Función helper para limpiar texto
 */
export const cleanText = (text: string): string => {
  return textValidator.clean(text);
};
