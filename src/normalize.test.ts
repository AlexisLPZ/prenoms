import { describe, expect, it } from 'vitest';
import { bucketOf, normalize } from './normalize.ts';

describe('normalize', () => {
  it('retire les accents et la casse', () => {
    expect(normalize('HÉLÈNE')).toBe('helene');
    expect(normalize('LÉO')).toBe('leo');
    expect(normalize('François')).toBe('francois');
  });

  it('gère le tréma sur le Y et les ligatures courantes', () => {
    expect(normalize('ANAŸS')).toBe('anays');
    expect(normalize('ZOË')).toBe('zoe');
  });

  it('conserve apostrophes et tirets', () => {
    expect(normalize("ARC'HANTAEL")).toBe("arc'hantael");
    expect(normalize('JEAN-PIERRE')).toBe('jean-pierre');
  });

  it('ignore les espaces autour', () => {
    expect(normalize('  marie ')).toBe('marie');
  });
});

describe('bucketOf', () => {
  it('range par première lettre', () => {
    expect(bucketOf('leo')).toBe('l');
    expect(bucketOf('elodie')).toBe('e');
  });
  it('range le reste dans « autres »', () => {
    expect(bucketOf("'abc")).toBe('autres');
  });
});
