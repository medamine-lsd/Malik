/**
 * reglages-screen.js — Onglet Réglages complet de l'application.
 * Regroupe : Mes infos, Gamme AURA, Grossistes & Secteurs, Portefeuille,
 * Contrôle de synchronisation, Sauvegarde JSON, Apparence et À propos.
 * Reçoit : conteneur HTML #tab-reglages.
 * Renvoie : interface modulaire et persistante.
 */
import { createCard } from '../../components/card.js';
import { createField } from '../../components/field.js';
import { createButton } from '../../components/button.js';
import { showToast } from '../../components/toast.js';
import { showConfirmModal } from '../../components/confirm-modal.js';
import { settings } from '../../core/settings.js';
import { APP_VERSION } from '../../config/constants.js';
import { escapeHtml } from '../../core/text.js';
import { getActivationState, getDeviceId, verifyRemoteStatus, clearActivationState } from '../../core/device-lock.js';
import { renderProduitsManager } from './produits-manager.js';
import { renderListesManager } from './listes-manager.js';
import { renderBaseManager } from './base-manager.js';
import { renderSyncPanel } from './sync-panel.js';
import { exportLocalBackup, importLocalBackup } from './backup.js';
import { events } from '../../core/events.js';

export function initReglagesScreen(container) {
  container.innerHTML = '';

  // Bandeau supérieur Mode Constructeur avec verrouillage rapide
  const adminBanner = document.createElement('div');
  adminBanner.style.cssText = `
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px; background: #0F172A; color: #FFFFFF;
    border-radius: var(--radius-md); margin-bottom: 16px;
  `;
  adminBanner.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10B981;"></span>
      <span style="font-weight: 700; font-size: 13px; letter-spacing: 0.5px;">MODE CONSTRUCTEUR</span>
    </div>
    <button type="button" id="btn-lock-admin-top" class="btn btn-sm" style="background: rgba(255,255,255,0.18); color: #FFF; border: none; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 8px; cursor: pointer;">
      ✕ Quitter et verrouiller
    </button>
  `;
  adminBanner.querySelector('#btn-lock-admin-top').addEventListener('click', () => {
    events.emit('lock-admin');
  });
  container.appendChild(adminBanner);

  // 1. CARTE : SÉCURITÉ & ACCÈS DE L'APPAREIL (Device Lock)
  const activation = getActivationState();
  const deviceId = getDeviceId();

  const securityContent = document.createElement('div');
  securityContent.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; padding: 10px 12px; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: var(--radius-sm);">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="width: 8px; height: 8px; border-radius: 50%; background: #10B981;"></span>
        <span style="font-weight: 700; font-size: 13px; color: #065F46;">Appareil Vérifié & Actif</span>
      </div>
      <span style="font-size: 11px; color: #047857; font-weight: 600;">${escapeHtml(activation.label || 'Principal')}</span>
    </div>

    <div style="font-size: 12px; color: var(--text-muted); line-height: 1.6; margin-bottom: 14px;">
      <div><b>Clé active :</b> <span style="font-family: monospace; font-weight: bold; color: var(--text-main);">${escapeHtml(activation.licenseKey || 'CONFIGURÉE')}</span></div>
      <div><b>Identifiant appareil :</b> <span style="font-family: monospace; font-size: 11px;">${escapeHtml(deviceId)}</span></div>
    </div>
  `;

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap;';

  const checkLicenseBtn = createButton({
    text: 'Vérifier la licence',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: async () => {
      if (!navigator.onLine) {
        showToast({ message: 'Vous êtes hors-ligne. Licence active sur cet appareil.', type: 'info' });
        return;
      }
      checkLicenseBtn.disabled = true;
      try {
        const res = await verifyRemoteStatus();
        if (res.active) {
          showToast({ message: 'Licence active et autorisée ✔', type: 'success' });
        } else {
          showToast({ message: 'Accès désactivé par l’administrateur', type: 'error' });
          setTimeout(() => location.reload(), 1500);
        }
      } catch {
        showToast({ message: 'Erreur lors de la vérification', type: 'error' });
      } finally {
        checkLicenseBtn.disabled = false;
      }
    }
  });

  const disconnectBtn = createButton({
    text: 'Déconnecter',
    variant: 'danger',
    extraClass: 'btn-sm',
    onClick: () => {
      showConfirmModal({
        title: 'Déconnecter cet appareil ?',
        message: 'Vous devrez saisir à nouveau votre clé d’accès pour réactiver cet appareil.',
        confirmText: 'Déconnecter',
        cancelText: 'Annuler',
        onConfirm: () => {
          clearActivationState();
          location.reload();
        }
      });
    }
  });

  btnRow.appendChild(checkLicenseBtn);
  btnRow.appendChild(disconnectBtn);
  securityContent.appendChild(btnRow);

  const securityCard = createCard({
    title: 'Sécurité & Accès Appareil',
    children: [securityContent]
  });
  container.appendChild(securityCard);

  // 2. CARTE : GAMME DE PRODUITS AURA
  const produitsCard = createCard({ title: 'Produits & Gamme AURA' });
  renderProduitsManager(produitsCard.querySelector('.card-body'));
  container.appendChild(produitsCard);

  // 3. CARTE : GROSSISTES ET SECTEURS
  const listesCard = createCard({ title: 'Grossistes & Secteurs' });
  renderListesManager(listesCard.querySelector('.card-body'));
  container.appendChild(listesCard);

  // 4. CARTE : MON PORTEFEUILLE (MÉDECINS & PHARMACIES)
  const baseCard = createCard({ title: 'Mon portefeuille' });
  renderBaseManager(baseCard.querySelector('.card-body'));
  container.appendChild(baseCard);

  // 5. CARTE : SYNCHRONISATION SUPABASE
  const syncCard = createCard({ title: 'Synchronisation en ligne' });
  renderSyncPanel(syncCard.querySelector('.card-body'));
  container.appendChild(syncCard);

  // 6. CARTE : SAUVEGARDE & RESTAURATION (JSON)
  const backupCard = createCard({
    title: 'Sauvegarde & Restauration',
    children: [
      '<p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">Exportez une copie complète de toutes vos données locales (fichier .json) ou restaurez une sauvegarde précédente.</p>'
    ]
  });

  const backupBtnGroup = document.createElement('div');
  backupBtnGroup.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap;';

  const exportBtn = createButton({
    text: 'Exporter mes données (JSON)',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: async () => {
      try {
        const { filename } = await exportLocalBackup();
        showToast({ message: `Sauvegarde ${filename} téléchargée !`, type: 'success' });
      } catch (err) {
        showToast({ message: 'Erreur lors de l’export', type: 'error' });
      }
    }
  });

  const importFileInput = document.createElement('input');
  importFileInput.type = 'file';
  importFileInput.accept = '.json,application/json';
  importFileInput.style.display = 'none';

  const importBtn = createButton({
    text: 'Importer une sauvegarde',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: () => importFileInput.click()
  });

  importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    showConfirmModal({
      title: 'Restaurer une sauvegarde ?',
      message: `Toutes les données du fichier « ${file.name} » seront fusionnées avec votre carnet actuel.`,
      confirmText: 'Confirmer l’import',
      onConfirm: async () => {
        try {
          const { count } = await importLocalBackup(file);
          showToast({ message: `${count} lignes restaurées avec succès !`, type: 'success' });
        } catch {
          showToast({ message: 'Fichier invalide ou corrompu', type: 'error' });
        }
      }
    });
  });

  backupBtnGroup.appendChild(exportBtn);
  backupBtnGroup.appendChild(importBtn);
  backupBtnGroup.appendChild(importFileInput);
  backupCard.querySelector('.card-body').appendChild(backupBtnGroup);
  container.appendChild(backupCard);

  // 7. CARTE : APPARENCE
  const themeCard = createCard({
    title: 'Apparence & Thème',
    children: [
      '<p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">Choisissez le mode d’affichage qui vous convient le mieux sur le terrain.</p>'
    ]
  });

  const themeBtnGroup = document.createElement('div');
  themeBtnGroup.style.cssText = 'display: flex; gap: 8px;';

  const btnLight = createButton({
    text: 'Clair',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: () => {
      document.documentElement.setAttribute('data-theme', 'light');
      settings.set({ theme: 'light' });
      showToast({ message: 'Thème clair activé', type: 'info' });
    }
  });

  const btnDark = createButton({
    text: 'Sombre',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      settings.set({ theme: 'dark' });
      showToast({ message: 'Thème sombre activé', type: 'info' });
    }
  });

  const btnAuto = createButton({
    text: 'Auto (système)',
    variant: 'secondary',
    extraClass: 'btn-sm',
    onClick: () => {
      document.documentElement.removeAttribute('data-theme');
      settings.set({ theme: 'auto' });
      showToast({ message: 'Thème automatique selon le téléphone', type: 'info' });
    }
  });

  themeBtnGroup.appendChild(btnLight);
  themeBtnGroup.appendChild(btnDark);
  themeBtnGroup.appendChild(btnAuto);
  themeCard.querySelector('.card-body').appendChild(themeBtnGroup);
  container.appendChild(themeCard);

  // 8. CARTE : À PROPOS
  const aboutCard = createCard({
    title: 'À propos',
    children: [
      `
      <div style="font-size: 13px; line-height: 1.6; color: var(--text-muted);">
        <div><b>Laboratoire :</b> Africa Pure Lab (Algérie)</div>
        <div><b>Gamme :</b> AURA</div>
        <div style="margin-top: 10px;">
          <button type="button" id="btn-check-update" class="btn btn-sm btn-secondary">
            Vérifier les mises à jour
          </button>
        </div>
      </div>
      `
    ]
  });

  aboutCard.querySelector('#btn-check-update').addEventListener('click', async () => {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        showToast({ message: 'Application à jour', type: 'success' });
      } else {
        showToast({ message: 'Application à jour', type: 'info' });
      }
    }
  });

  container.appendChild(aboutCard);
}
