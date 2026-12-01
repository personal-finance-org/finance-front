import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { Api } from './api';

describe('Api', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [...provideTestBase()] });
    expect(TestBed.inject(Api)).toBeTruthy();
  });
});
