import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { Notify } from './notify';

describe('Notify', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [...provideTestBase()] });
    expect(TestBed.inject(Notify)).toBeTruthy();
  });
});
