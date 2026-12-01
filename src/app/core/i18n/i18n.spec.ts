import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { I18n } from './i18n';

describe('I18n', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [...provideTestBase()] });
    expect(TestBed.inject(I18n)).toBeTruthy();
  });
});
