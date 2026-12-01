import { TestBed } from '@angular/core/testing';
import { Loading } from './loading';

describe('Loading', () => {
  afterEach(() => vi.useRealTimers());

  it('está ocupado mientras haya peticiones y se libera al terminar', () => {
    const loading = TestBed.inject(Loading);
    loading.start();
    loading.start();
    expect(loading.busy()).toBe(true);
    loading.stop();
    expect(loading.busy()).toBe(true);
    loading.stop();
    expect(loading.busy()).toBe(false);
  });

  it('solo se hace visible tras el retraso (evita parpadeos)', () => {
    vi.useFakeTimers();
    const loading = TestBed.inject(Loading);
    loading.start();
    expect(loading.visible()).toBe(false);
    vi.advanceTimersByTime(300);
    expect(loading.visible()).toBe(true);
    loading.stop();
    expect(loading.visible()).toBe(false);
  });
});
