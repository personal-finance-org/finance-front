import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Auth } from './auth';

const KEY = 'finanzas.lock';
const PROMPT_MS = 60_000;

/** Minutos en segundo plano antes de volver a pedir Face ID / huella (0 = al instante). */
export const LOCK_TIMEOUTS = [0, 1, 5, 15, 60] as const;
export type LockTimeout = (typeof LOCK_TIMEOUTS)[number];

interface LockConfig { userId: string; credentialId: string; timeout: LockTimeout; }

const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const random = (n = 32) => crypto.getRandomValues(new Uint8Array(n));

/**
 * Bloqueo de la app con la biometría del dispositivo (Face ID, Touch ID, huella), como WhatsApp.
 * Usa WebAuthn con el autenticador del propio dispositivo solo para confirmar que es la persona dueña;
 * no envía nada al servidor. La sesión (JWT) sigue igual: esto es una barrera local, por dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class AppLock {
  private readonly auth = inject(Auth);
  private readonly doc = inject(DOCUMENT);

  private readonly config = signal<LockConfig | null>(this.read());
  private hiddenAt: number | null = null;
  private prompting = false;

  /** El dispositivo tiene biometría / bloqueo de pantalla utilizable por la web. */
  readonly supported = signal(false);
  /** Activado para la persona con sesión iniciada (si inicia otra cuenta en el dispositivo, no aplica). */
  readonly enabled = computed(() => { const c = this.config(); return !!c && c.userId === this.auth.user()?.id; });
  readonly timeout = computed<LockTimeout>(() => this.config()?.timeout ?? 1);
  private readonly _locked = signal(this.enabled());
  /** La pantalla de bloqueo debe cubrir la app. */
  readonly locked = computed(() => this._locked() && this.enabled());

  constructor() {
    this.detect();
    this.doc.addEventListener('visibilitychange', () => this.onVisibility());
    // Al cerrar sesión no queda nada bloqueado.
    effect(() => { if (!this.auth.user()) this._locked.set(false); });
  }

  /** Registra la biometría del dispositivo y activa el bloqueo. Devuelve false si la persona canceló. */
  async enable(): Promise<boolean> {
    const u = this.auth.user();
    if (!u || !this.supported()) return false;
    try {
      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge: random(),
          rp: { name: 'Finanzas' },
          user: { id: random(16), name: u.email, displayName: u.name },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
          timeout: PROMPT_MS,
        },
      })) as PublicKeyCredential | null;
      if (!cred) return false;
      this.save({ userId: u.id, credentialId: toB64(cred.rawId), timeout: this.timeout() });
      this._locked.set(false);
      return true;
    } catch { return false; }
  }

  /** Para desactivarlo también hay que confirmar con la biometría. */
  async disable(): Promise<boolean> {
    if (!(await this.verify())) return false;
    this.save(null);
    return true;
  }

  setTimeout(timeout: LockTimeout) {
    const c = this.config();
    if (c) this.save({ ...c, timeout });
  }

  /** Pide Face ID / huella y, si es correcta, quita el bloqueo. */
  async unlock(): Promise<boolean> {
    const ok = await this.verify();
    if (ok) this._locked.set(false);
    return ok;
  }

  /** Salida de emergencia (biometría cambiada o no disponible): olvida el bloqueo y vuelve al login. */
  usePassword() {
    this.save(null);
    this._locked.set(false);
    this.auth.logout();
  }

  private async verify(): Promise<boolean> {
    const c = this.config();
    if (!c || this.prompting) return false;
    this.prompting = true;
    try {
      const res = await navigator.credentials.get({
        publicKey: {
          challenge: random(),
          allowCredentials: [{ type: 'public-key', id: fromB64(c.credentialId), transports: ['internal'] }],
          userVerification: 'required',
          timeout: PROMPT_MS,
        },
      });
      return !!res;
    } catch { return false; } finally { this.prompting = false; }
  }

  private onVisibility() {
    if (!this.enabled()) return;
    if (this.doc.visibilityState === 'hidden') {
      this.hiddenAt = Date.now();
      // "Al instante": se bloquea antes de salir, así la vista previa del selector de apps no muestra datos.
      if (this.timeout() === 0) this._locked.set(true);
    } else if (this.hiddenAt !== null) {
      if (Date.now() - this.hiddenAt >= this.timeout() * 60_000) this._locked.set(true);
      this.hiddenAt = null;
    }
  }

  private async detect() {
    try {
      const ok = !!window.PublicKeyCredential && window.isSecureContext
        && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
      this.supported.set(ok);
    } catch { this.supported.set(false); }
  }

  private save(c: LockConfig | null) {
    this.config.set(c);
    try { c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY); } catch { /* sin persistencia */ }
  }

  private read(): LockConfig | null {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as LockConfig | null; } catch { return null; }
  }
}
