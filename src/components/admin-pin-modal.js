/**
 * admin-pin-modal.js — Dialogue sécurisé de saisie du code PIN administrateur (6 chiffres).
 * Déclenché par les 5 taps secrets sur la date de l'en-tête.
 * Code PIN constructeur officiel : 077566
 */

const ADMIN_PIN = '077566';

export function showAdminPinModal({ onSuccess = null, onCancel = null } = {}) {
  // Supprimer un modal existant éventuel
  const existing = document.getElementById('admin-pin-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'admin-pin-modal';
  overlay.style.cssText = `
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(15, 23, 42, 0.65);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    animation: fadeIn 0.15s ease-out;
  `;

  const card = document.createElement('div');
  card.style.cssText = `
    background: #FFFFFF;
    border-radius: 16px;
    padding: 24px;
    max-width: 320px;
    width: 100%;
    text-align: center;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    border: 1px solid rgba(0, 122, 255, 0.2);
    box-sizing: border-box;
  `;

  card.innerHTML = `
    <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(0, 122, 255, 0.1); color: #007AFF; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px;">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
      </svg>
    </div>
    <h3 style="font-size: 16px; font-weight: 800; color: #0F172A; margin: 0 0 4px; font-family: var(--font-title, sans-serif);">
      Accès Administrateur
    </h3>
    <p style="font-size: 12px; color: #64748B; margin: 0 0 16px;">
      Entrez votre code secret à 6 chiffres
    </p>

    <div style="margin-bottom: 14px;">
      <input type="password" id="admin-pin-input" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"
        style="width: 100%; box-sizing: border-box; text-align: center; font-size: 22px; font-weight: 800; letter-spacing: 6px; padding: 10px 12px; border: 2px solid #CBD5E1; border-radius: 10px; font-family: monospace; outline: none; transition: border-color 0.2s;" />
      <div id="admin-pin-error" style="display: none; color: #EF4444; font-size: 12px; font-weight: 700; margin-top: 6px;">Code incorrect</div>
    </div>

    <div style="display: flex; gap: 8px;">
      <button type="button" id="admin-pin-cancel" class="btn btn-secondary" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 600;">
        Annuler
      </button>
      <button type="button" id="admin-pin-submit" class="btn btn-primary" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 700;">
        Valider
      </button>
    </div>
  `;

  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const input = card.querySelector('#admin-pin-input');
  const errorEl = card.querySelector('#admin-pin-error');
  const cancelBtn = card.querySelector('#admin-pin-cancel');
  const submitBtn = card.querySelector('#admin-pin-submit');

  setTimeout(() => input.focus(), 50);

  function closeModal() {
    overlay.remove();
    if (typeof onCancel === 'function') onCancel();
  }

  function verifyPin() {
    const entered = input.value.trim();
    if (entered === ADMIN_PIN) {
      input.style.borderColor = '#10B981';
      errorEl.style.display = 'none';
      setTimeout(() => {
        overlay.remove();
        if (typeof onSuccess === 'function') {
          onSuccess();
        }
      }, 150);
    } else {
      input.style.borderColor = '#EF4444';
      errorEl.style.display = 'block';
      input.value = '';
      input.focus();
    }
  }

  // Vérification automatique dès la saisie du 6ème chiffre
  input.addEventListener('input', () => {
    errorEl.style.display = 'none';
    input.style.borderColor = '#007AFF';
    if (input.value.length === 6) {
      verifyPin();
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      verifyPin();
    } else if (e.key === 'Escape') {
      closeModal();
    }
  });

  submitBtn.addEventListener('click', verifyPin);
  cancelBtn.addEventListener('click', closeModal);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
}
