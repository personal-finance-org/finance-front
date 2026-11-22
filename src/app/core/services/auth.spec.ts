import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { Auth } from './auth';

describe('Auth', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [...provideTestBase()] });
    expect(TestBed.inject(Auth)).toBeTruthy();
  });
});
