/**
 * device-lock.js — Gestion de la licence, de l'empreinte d'appareil et du verrouillage (Device Lock).
 * Assure la sécurité d'accès exclusive au téléphone autorisé :
 * - Génération et persistance de l'identifiant d'appareil unique
 * - Liaison unique (1 clé = 1 téléphone) via Supabase RPC
 * - Persistance locale pour un fonctionnement 100% hors-ligne (Offline-first)
 * - Vérification silencieuse périodique en arrière-plan
 */
import { newId } from './id.js';
import { supabase } from './supabase-client.js';

const STORAGE_KEY_STATUS = 'malik_license_status';
const STORAGE_KEY_DEVICE = 'malik_device_id';

// Mémoire de secours si localStorage n'est pas disponible (ex: SSR / tests)
const memoryStore = new Map();

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryStore.get(k) || null,
    setItem: (k, v) => memoryStore.set(k, String(v)),
    removeItem: (k) => memoryStore.delete(k),
    clear: () => memoryStore.clear()
  };
}

/**
 * Récupère ou génère un identifiant persistant pour cet appareil.
 */
export function getDeviceId() {
  try {
    const storage = getStorage();
    let id = storage.getItem(STORAGE_KEY_DEVICE);
    if (!id || String(id).trim() === '') {
      id = `dev_${newId()}`;
      storage.setItem(STORAGE_KEY_DEVICE, id);
    }
    return id;
  } catch (err) {
    console.warn('Erreur accès storage pour deviceId:', err);
    return `dev_fallback_${Date.now()}`;
  }
}

/**
 * Capture les caractéristiques synthétiques de l'appareil pour le tableau de bord du constructeur.
 */
export function getDeviceInfo() {
  try {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    let os = 'Inconnu';
    if (/android/i.test(ua)) os = 'Android';
    else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
    else if (/windows/i.test(ua)) os = 'Windows';
    else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
    else if (/linux/i.test(ua)) os = 'Linux';

    let browser = 'Navigateur';
    if (/chrome|crios/i.test(ua) && !/edge|edg/i.test(ua)) browser = 'Chrome';
    else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
    else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
    else if (/edg/i.test(ua)) browser = 'Edge';

    const width = (typeof window !== 'undefined' && window.screen?.width) || 0;
    const height = (typeof window !== 'undefined' && window.screen?.height) || 0;

    return `${os} (${browser})${width ? ` - ${width}x${height}` : ''}`;
  } catch {
    return 'Appareil mobile';
  }
}

/**
 * Récupère l'état d'activation actuel de l'appareil (instantané et synchrone).
 */
export function getActivationState() {
  try {
    const storage = getStorage();
    const raw = storage.getItem(STORAGE_KEY_STATUS);
    if (!raw) return { isActivated: false };
    const parsed = JSON.parse(raw);
    return {
      isActivated: Boolean(parsed && parsed.isActivated),
      licenseKey: parsed?.licenseKey || '',
      deviceId: parsed?.deviceId || '',
      label: parsed?.label || '',
      activatedAt: parsed?.activatedAt || null
    };
  } catch (err) {
    console.warn('Erreur lecture état d’activation:', err);
    return { isActivated: false };
  }
}

/**
 * Enregistre localement le certificat d'activation.
 */
export function saveActivationState({ licenseKey, deviceId, label = '' }) {
  try {
    const storage = getStorage();
    const payload = {
      isActivated: true,
      licenseKey: (licenseKey || '').toUpperCase().trim(),
      deviceId: deviceId || getDeviceId(),
      label: label || '',
      activatedAt: new Date().toISOString()
    };
    storage.setItem(STORAGE_KEY_STATUS, JSON.stringify(payload));
    return payload;
  } catch (err) {
    console.error('Erreur écriture état activation:', err);
    return null;
  }
}

/**
 * Révoque l'activation locale.
 */
export function clearActivationState() {
  try {
    const storage = getStorage();
    storage.removeItem(STORAGE_KEY_STATUS);
  } catch (err) {
    console.warn('Erreur suppression activation:', err);
  }
}

/**
 * Tente d'activer l'appareil auprès de Supabase avec la clé saisie.
 * @param {string} rawKey Clé saisie par l'utilisateur (ex: AURA-AMINE-2026)
 * @returns {Promise<{ success: boolean, message?: string, label?: string }>}
 */
export async function activateWithKey(rawKey) {
  const normKey = String(rawKey || '').toUpperCase().trim();
  if (!normKey) {
    return { success: false, message: 'Veuillez saisir votre clé d’activation.' };
  }

  const deviceId = getDeviceId();
  const deviceInfo = getDeviceInfo();

  if (!supabase) {
    return {
      success: false,
      message: 'Connexion à la base de données non disponible. Vérifiez la configuration.'
    };
  }

  try {
    const { data, error } = await supabase.rpc('verify_and_bind_device', {
      p_license_key: normKey,
      p_device_id: deviceId,
      p_device_name: deviceInfo
    });

    if (error) {
      if (error.code === 'PGRST202' || error.message?.includes('verify_and_bind_device')) {
        return {
          success: false,
          message: 'La table des licences n’a pas encore été installée dans Supabase. Veuillez exécuter le script SQL migration_licenses.sql.'
        };
      }
      return {
        success: false,
        message: `Erreur serveur : ${error.message || 'Impossible de vérifier la clé.'}`
      };
    }

    if (data && data.success) {
      saveActivationState({
        licenseKey: normKey,
        deviceId,
        label: data.label || ''
      });
      return {
        success: true,
        label: data.label,
        firstActivation: Boolean(data.first_activation)
      };
    }

    return {
      success: false,
      message: data?.message || 'Clé d’activation invalide.'
    };
  } catch (err) {
    return {
      success: false,
      message: `Erreur de connexion : ${err.message || 'Vérifiez votre réseau internet.'}`
    };
  }
}

/**
 * Vérification silencieuse de l'état de la licence auprès de Supabase.
 * Fonctionne en arrière-plan sans bloquer l'utilisateur si hors-ligne.
 */
export async function verifyRemoteStatus() {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : false;
  if (!isOnline || !supabase) {
    return { online: false, active: true };
  }

  const current = getActivationState();
  if (!current.isActivated) {
    return { online: true, active: false };
  }

  const deviceId = getDeviceId();

  try {
    const { data, error } = await supabase.rpc('check_device_status', {
      p_device_id: deviceId
    });

    if (error) {
      console.warn('Erreur check_device_status silencieux:', error.message);
      return { online: true, active: true }; // Tolérance panne réseau
    }

    if (data && data.active === false) {
      clearActivationState();
      return { online: true, active: false };
    }

    return { online: true, active: true, label: data?.label };
  } catch (err) {
    console.warn('Erreur vérification licence silencieuse:', err);
    return { online: true, active: true };
  }
}
