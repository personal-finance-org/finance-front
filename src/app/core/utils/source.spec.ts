import { Account } from '../models/models';
import { accountSource, parseSource, pocketSource } from './source';

const accounts = [{ _id: 'a1', pockets: [{ _id: 'p1' }] }] as unknown as Account[];

describe('source', () => {
  it('construye los identificadores de origen', () => {
    expect(accountSource('a1')).toBe('a:a1');
    expect(pocketSource('p1')).toBe('p:p1');
  });

  it('interpreta una cuenta', () => {
    expect(parseSource('a:a1', accounts)).toEqual({ accountId: 'a1' });
  });

  it('interpreta un bolsillo y su cuenta', () => {
    expect(parseSource('p:p1', accounts)).toEqual({ accountId: 'a1', pocketId: 'p1' });
  });

  it('devuelve null si está vacío o el bolsillo no existe', () => {
    expect(parseSource('', accounts)).toBeNull();
    expect(parseSource('p:zzz', accounts)).toBeNull();
  });
});
