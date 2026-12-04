import { TestBed } from '@angular/core/testing';
import { provideTestBase } from '../../../testing/providers';
import { AppLock } from './app-lock';

const USER = { id: 'u1', email: 'a@b.co', name: 'Ana', language: null, currency: 'COP' };

function setup(lock?: { userId: string; timeout: number }) {
  localStorage.clear();
  localStorage.setItem('finanzas.session', JSON.stringify({ accessToken: 't', user: USER }));
  if (lock) localStorage.setItem('finanzas.lock', JSON.stringify({ credentialId: 'AQID', ...lock }));
  TestBed.configureTestingModule({ providers: [...provideTestBase()] });
  return TestBed.inject(AppLock);
}

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('AppLock', () => {
  afterEach(() => { vi.useRealTimers(); setVisibility('visible'); localStorage.clear(); });

  it('sin configurar no está activo ni bloqueado', () => {
    const lock = setup();
    expect(lock.enabled()).toBe(false);
    expect(lock.locked()).toBe(false);
  });

  it('si está activo, arranca bloqueada', () => {
    const lock = setup({ userId: 'u1', timeout: 1 });
    expect(lock.enabled()).toBe(true);
    expect(lock.locked()).toBe(true);
  });

  it('no aplica a otra cuenta en el mismo dispositivo', () => {
    const lock = setup({ userId: 'otra', timeout: 1 });
    expect(lock.enabled()).toBe(false);
    expect(lock.locked()).toBe(false);
  });

  it('se vuelve a bloquear solo si estuvo en segundo plano más del tiempo elegido', async () => {
    vi.useFakeTimers();
    const lock = setup({ userId: 'u1', timeout: 1 });
    Object.defineProperty(navigator, 'credentials', { configurable: true, value: { get: async () => ({}) } });
    expect(await lock.unlock()).toBe(true);
    expect(lock.locked()).toBe(false);

    setVisibility('hidden');
    vi.advanceTimersByTime(30_000);
    setVisibility('visible');
    expect(lock.locked()).toBe(false);

    setVisibility('hidden');
    vi.advanceTimersByTime(61_000);
    setVisibility('visible');
    expect(lock.locked()).toBe(true);
  });

  it('"al instante" bloquea apenas la app pasa a segundo plano', async () => {
    const lock = setup({ userId: 'u1', timeout: 0 });
    Object.defineProperty(navigator, 'credentials', { configurable: true, value: { get: async () => ({}) } });
    await lock.unlock();
    setVisibility('hidden');
    expect(lock.locked()).toBe(true);
  });

  it('si la biometría falla, sigue bloqueada', async () => {
    const lock = setup({ userId: 'u1', timeout: 1 });
    Object.defineProperty(navigator, 'credentials', { configurable: true, value: { get: async () => { throw new DOMException('x', 'NotAllowedError'); } } });
    expect(await lock.unlock()).toBe(false);
    expect(lock.locked()).toBe(true);
  });
});
