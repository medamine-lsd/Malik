/**
 * activation-screen.js — Écran d'accueil et d'activation de licence pour l'appareil.
 * S'affiche uniquement lors du premier lancement de l'application sur un nouvel appareil.
 * Design épuré, professionnel et corporate (sans emoji, icône SVG vectorielle).
 */
import { activateWithKey, getDeviceId } from '../core/device-lock.js';

export function initActivationScreen(container, onActivated) {
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'activation-screen-wrapper';
  wrapper.style.cssText = `
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px 16px;
    background: linear-gradient(180deg, #F0F6FF 0%, #FFFFFF 100%);
    box-sizing: border-box;
    font-family: var(--font-body, -apple-system, BlinkMacSystemFont, sans-serif);
  `;

  const card = document.createElement('div');
  card.className = 'card activation-card';
  card.style.cssText = `
    max-width: 420px;
    width: 100%;
    padding: 32px 24px;
    box-shadow: 0 10px 25px -5px rgba(0, 122, 255, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.04);
    border-radius: var(--radius-lg, 16px);
    border: 1px solid rgba(0, 122, 255, 0.15);
    background: #FFFFFF;
    text-align: center;
    box-sizing: border-box;
  `;

  // 1. Icône vectorielle SVG de sécurité (Cadenas / Bouclier AURA)
  const iconWrapper = document.createElement('div');
  iconWrapper.style.cssText = `
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: rgba(0, 122, 255, 0.1);
    color: var(--brand, #007AFF);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 20px;
  `;
  iconWrapper.innerHTML = `
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
    </svg>
  `;
  card.appendChild(iconWrapper);

  // 2. Titre et sous-titre
  const title = document.createElement('h2');
  title.textContent = 'Espace Médical Privé';
  title.style.cssText = `
    font-family: var(--font-title, sans-serif);
    font-size: 20px;
    font-weight: 800;
    color: var(--text-main, #0F172A);
    margin: 0 0 6px;
    letter-spacing: -0.3px;
  `;
  card.appendChild(title);

  const subtitle = document.createElement('p');
  subtitle.textContent = 'Africa Pure Lab — Gamme AURA';
  subtitle.style.cssText = `
    font-size: 13px;
    font-weight: 600;
    color: var(--brand, #007AFF);
    margin: 0 0 24px;
  `;
  card.appendChild(subtitle);

  // 3. Message explicatif
  const desc = document.createElement('p');
  desc.textContent = 'Veuillez saisir votre clé d’accès pour activer l’application sur cet appareil :';
  desc.style.cssText = `
    font-size: 13px;
    color: var(--text-muted, #64748B);
    line-height: 1.5;
    margin: 0 0 18px;
    text-align: left;
  `;
  card.appendChild(desc);

  // 4. Formulaire de saisie
  const form = document.createElement('form');
  form.style.cssText = 'display: flex; flex-direction: column; gap: 14px;';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'EX: AURA-AMINE-2026';
  input.required = true;
  input.autocomplete = 'off';
  input.autocapitalize = 'characters';
  input.spellcheck = false;
  input.className = 'field-input';
  input.style.cssText = `
    text-align: center;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 1.5px;
    padding: 12px 14px;
    text-transform: uppercase;
    border-radius: var(--radius-md, 10px);
    border: 1.5px solid var(--border, #CBD5E1);
  `;
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase();
    errorBanner.style.display = 'none';
  });
  form.appendChild(input);

  // Bannière d'erreur (masquée par défaut)
  const errorBanner = document.createElement('div');
  errorBanner.style.cssText = `
    display: none;
    background: #FEE2E2;
    border: 1px solid #EF4444;
    color: #991B1B;
    padding: 10px 12px;
    border-radius: var(--radius-sm, 8px);
    font-size: 12px;
    font-weight: 600;
    text-align: left;
    line-height: 1.4;
  `;
  form.appendChild(errorBanner);

  // Bouton de validation
  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary';
  submitBtn.style.cssText = `
    padding: 13px 20px;
    font-size: 14px;
    font-weight: 700;
    border-radius: var(--radius-md, 10px);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  `;
  submitBtn.textContent = 'Activer mon appareil';
  form.appendChild(submitBtn);

  // 5. Note d'information de verrouillage
  const notice = document.createElement('p');
  notice.innerHTML = 'Cette clé associe de façon définitive cet appareil à votre compte. Aucun mot de passe ne sera redemandé au quotidien.';
  notice.style.cssText = `
    font-size: 11px;
    color: var(--text-muted, #94A3B8);
    line-height: 1.4;
    margin: 18px 0 0;
  `;
  card.appendChild(form);
  card.appendChild(notice);

  wrapper.appendChild(card);
  container.appendChild(wrapper);

  setTimeout(() => input.focus(), 100);

  // Soumission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = input.value.trim();
    if (!key) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Vérification en cours...';
    errorBanner.style.display = 'none';

    try {
      const res = await activateWithKey(key);
      if (res.success) {
        submitBtn.textContent = 'Appareil activé ✔';
        submitBtn.style.background = '#10B981';

        setTimeout(() => {
          if (typeof onActivated === 'function') {
            onActivated();
          }
        }, 500);
      } else {
        errorBanner.textContent = res.message || 'Clé d’activation invalide.';
        errorBanner.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Activer mon appareil';
      }
    } catch (err) {
      errorBanner.textContent = 'Une erreur inattendue est survenue. Vérifiez votre connexion.';
      errorBanner.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Activer mon appareil';
    }
  });
}
