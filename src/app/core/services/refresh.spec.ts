import { TestBed } from '@angular/core/testing';
import { Refresh } from './refresh';

describe('Refresh', () => {
  it('bump incrementa la versión', () => {
    const refresh = TestBed.inject(Refresh);
    const before = refresh.version();
    refresh.bump();
    expect(refresh.version()).toBe(before + 1);
  });
});
