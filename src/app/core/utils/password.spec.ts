import { FormControl } from '@angular/forms';
import { passwordChecks, strongPassword } from './password';

describe('passwordChecks', () => {
  it('acepta una contraseña que cumple todas las reglas', () => {
    expect(Object.values(passwordChecks('Abc#9xZq')).every(Boolean)).toBe(true);
  });

  it('valida el largo entre 6 y 12', () => {
    expect(passwordChecks('Ab#1x').length).toBe(false);
    expect(passwordChecks('Abc#9xZqMnPr1').length).toBe(false);
  });

  it('exige mayúscula, minúscula, número y especial', () => {
    const c = passwordChecks('abcdef');
    expect(c.upper).toBe(false);
    expect(c.digit).toBe(false);
    expect(c.special).toBe(false);
    expect(c.lower).toBe(true);
  });

  it('detecta secuencias numéricas, alfabéticas y de caracteres', () => {
    expect(passwordChecks('Ab#1234x').noNumericRun).toBe(false);
    expect(passwordChecks('Zabcd#9x').noAlphaRun).toBe(false);
    expect(passwordChecks('Zx#9$%&*!').noCharRun).toBe(true);
  });
});

describe('strongPassword', () => {
  it('devuelve null si es fuerte y weakPassword si no', () => {
    expect(strongPassword(new FormControl('Abc#9xZq'))).toBeNull();
    expect(strongPassword(new FormControl('123'))).toEqual({ weakPassword: true });
  });
});
