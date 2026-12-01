import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { PwaInstall } from './pwa';

describe('PwaInstall', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [...provideTestBase()] });
    expect(TestBed.inject(PwaInstall)).toBeTruthy();
  });
});
