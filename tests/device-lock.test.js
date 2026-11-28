import { describe, it, expect, beforeEach } from 'vitest';
import {
  getDeviceId,
  getDeviceInfo,
  getActivationState,
  saveActivationState,
  clearActivationState
} from '../src/core/device-lock.js';

describe('device-lock.js — Sécurité et persistance de licence', () => {
  beforeEach(() => {
    clearActivationState();
  });

  it('génère un identifiant unique et stable pour l’appareil', () => {
    const id1 = getDeviceId();
    expect(id1).toBeTruthy();
    expect(id1.startsWith('dev_')).toBe(true);

    // Les appels suivants doivent renvoyer exactement le même identifiant
    const id2 = getDeviceId();
    expect(id2).toBe(id1);
  });

  it('gère correctement l’état d’activation local', () => {
    // 1. Initialement non activé
    const initial = getActivationState();
    expect(initial.isActivated).toBe(false);

    // 2. Enregistrement d'une clé de licence
    saveActivationState({
      licenseKey: 'AURA-AMINE-2026',
      deviceId: 'dev_test123',
      label: 'Téléphone Test'
    });

    const active = getActivationState();
    expect(active.isActivated).toBe(true);
    expect(active.licenseKey).toBe('AURA-AMINE-2026');
    expect(active.deviceId).toBe('dev_test123');
    expect(active.label).toBe('Téléphone Test');

    // 3. Révocation / Déconnexion
    clearActivationState();
    const revoked = getActivationState();
    expect(revoked.isActivated).toBe(false);
  });

  it('extrait des informations synthétiques lisibles sur l’appareil', () => {
    const info = getDeviceInfo();
    expect(typeof info).toBe('string');
    expect(info.length).toBeGreaterThan(0);
  });
});
