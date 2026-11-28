/**
 * pharmacies-screen.js — Écran officiel de gestion des pharmacies et des visites commerciales.
 * Aligné sur le design Photo 4 (Bleu AURA Moderne, recherche compacte avec boutons ✔ et +,
 * formulaire ouvert par défaut, liste des visites du jour épurée sans emoji).
 * Reçoit : conteneur de l'onglet #tab-pharmacies.
 * Renvoie : interface interactive connectée à IndexedDB.
 */
import { createPharmacieForm } from './pharmacie-form.js';
import { pharmaciesRepo } from './pharmacies-repo.js';
import { showToast } from '../../components/toast.js';
import { createEmptyState } from '../../components/empty-state.js';
import { todayLocal } from '../../core/dates.js';
import { escapeHtml, normalize } from '../../core/text.js';
import { events } from '../../core/events.js';
import { getLocalDb } from '../../core/db-local.js';
import { TABLES } from '../../config/constants.js';

export function initPharmaciesScreen(container) {
  container.innerHTML = '';

  let currentDate = todayLocal();
  let allPharmacies = [];
  let allProduitsMap = new Map();
  let visitedPharmIdsToday = new Set();

  // 1. ZONE DE RECHERCHE RAPIDE COMPACTE (Photo 4 Style)
  const searchRow = document.createElement('div');
  searchRow.className = 'search-row';
  searchRow.style.cssText = 'display: flex; gap: 8px; align-items: center; margin: 0 14px 14px;';

  const inputWrapper = document.createElement('div');
  inputWrapper.style.cssText = 'position: relative; flex: 1; min-width: 0;';

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'field-input search-input';
  searchInput.placeholder = "Taper le nom de l'officine...";
  searchInput.style.cssText = `
    min-height: 42px; font-size: 14px; padding: 8px 34px 8px 14px;
    border-radius: var(--radius-md); border: 1.5px solid var(--border);
    box-shadow: var(--shadow-soft);
  `;

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.innerHTML = '✕';
  clearBtn.style.cssText = `
    position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
    background: none; border: none; font-size: 14px; color: var(--text-muted);
    cursor: pointer; display: none; width: 22px; height: 22px; line-height: 1;
  `;

  inputWrapper.appendChild(searchInput);
  inputWrapper.appendChild(clearBtn);

  // Suggestions déroulantes
  const dropdown = document.createElement('div');
  dropdown.className = 'autocomplete-dropdown';
  dropdown.style.cssText = `
    position: absolute; top: calc(100% + 4px); left: 0; right: 0;
    background: var(--bg-card); border-radius: var(--radius-md);
    box-shadow: var(--shadow-float); border: 1px solid var(--border);
    max-height: 240px; overflow-y: auto; z-index: 1000; display: none;
  `;
  inputWrapper.appendChild(dropdown);
  searchRow.appendChild(inputWrapper);

  // Bouton Validation rapide ✔ (Photo 4)
  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'btn-icon-sq btn-check';
  checkBtn.innerHTML = '✔';
  checkBtn.title = 'Valider / Enregistrer la visite';
  checkBtn.addEventListener('click', () => {
    form.submit();
  });
  searchRow.appendChild(checkBtn);

  // Bouton Nouvelle Pharmacie (+)
  const addPharmBtn = document.createElement('button');
  addPharmBtn.type = 'button';
  addPharmBtn.className = 'btn-icon-sq btn-add-med';
  addPharmBtn.innerHTML = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 5v14M5 12h14"></path>
    </svg>
  `;
  addPharmBtn.title = 'Nouvelle pharmacie';
  addPharmBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    dropdown.style.display = 'none';
    form.reset();
    form.element.style.display = 'block';
  });
  searchRow.appendChild(addPharmBtn);

  container.appendChild(searchRow);

  // 2. FORMULAIRE DE SAISIE (ouvert par défaut)
  const form = createPharmacieForm({
    onSaveVisite: async (res) => {
      if (res.error) {
        showToast({ message: res.error, type: 'error' });
        return;
      }
      await handleSaveVisite(res.data);
    },
    onCancelEdit: () => {
      form.reset();
      searchInput.value = '';
      clearBtn.style.display = 'none';
    }
  });
  container.appendChild(form.element);

  // 3. LISTE DES VISITES PHARMACIES DU JOUR
  const listSection = document.createElement('div');
  listSection.className = 'screen-section';
  listSection.style.marginTop = '16px';
  listSection.innerHTML = `
    <div class="section-header">
      <h3 class="section-title">Visites pharmacies du jour (<span id="pharm-visit-count">0</span>)</h3>
    </div>
    <div id="pharm-visits-list"></div>
  `;
  container.appendChild(listSection);

  const visitsListEl = listSection.querySelector('#pharm-visits-list');
  const countEl = listSection.querySelector('#pharm-visit-count');

  // Gestion de la recherche et autocomplétion
  function closeDropdown() {
    dropdown.style.display = 'none';
    dropdown.innerHTML = '';
  }

  function renderSuggestions(query) {
    const q = normalize(query);
    if (!q) {
      closeDropdown();
      return;
    }

    // Filtrer les pharmacies : exclure celles déjà visitées aujourd'hui
    const matches = allPharmacies
      .filter(p => !visitedPharmIdsToday.has(p.id))
      .filter(p => normalize(`${p.nom} ${p.secteur || ''} ${p.grossiste_habituel || ''}`).includes(q))
      .slice(0, 8);

    dropdown.innerHTML = '';
    if (matches.length === 0) {
      const addRow = document.createElement('div');
      addRow.style.cssText = 'padding: 12px 14px; font-size: 13px; font-weight: 600; color: var(--brand); cursor: pointer;';
      addRow.innerHTML = `+ Créer l'officine <b>« ${escapeHtml(query.trim())} »</b>`;
      addRow.addEventListener('click', () => {
        closeDropdown();
        form.reset();
        form.loadPharmacie({ nom: query.trim() });
      });
      dropdown.appendChild(addRow);
      dropdown.style.display = 'block';
      return;
    }

    for (const p of matches) {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      item.style.cssText = 'padding: 10px 14px; border-bottom: 1px solid var(--border); cursor: pointer;';
      item.innerHTML = `
        <div style="font-weight: 700; font-size: 14px; color: var(--text-main);">${escapeHtml(p.nom)}</div>
        <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(p.secteur || 'Secteur')} · Grossiste : ${escapeHtml(p.grossiste_habituel || 'N/A')}</div>
      `;
      item.addEventListener('click', () => {
        closeDropdown();
        searchInput.value = p.nom;
        clearBtn.style.display = 'block';
        form.loadPharmacie(p);
      });
      dropdown.appendChild(item);
    }
    dropdown.style.display = 'block';
  }

  searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    clearBtn.style.display = val ? 'block' : 'none';
    renderSuggestions(val);
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    closeDropdown();
    form.reset();
  });

  document.addEventListener('click', (e) => {
    if (!searchRow.contains(e.target)) {
      closeDropdown();
    }
  });

  /**
   * Sauvegarde de la visite avec anti-doublon et mise à jour.
   */
  async function handleSaveVisite(data) {
    let pharmacieId = data.pharmacie_id;

    // A. Nouvelle pharmacie ou vérification anti-doublon
    if (!pharmacieId) {
      const duplicate = await pharmaciesRepo.findDuplicate(data.nom, data.secteur);
      if (duplicate) {
        pharmacieId = duplicate.id;
        data.pharmacie_id = duplicate.id;
      } else {
        const newPharm = await pharmaciesRepo.savePharmacie({
          nom: data.nom,
          secteur: data.secteur,
          grossiste_habituel: data.grossiste
        });
        pharmacieId = newPharm.id;
        data.pharmacie_id = newPharm.id;
      }
    } else {
      const existing = await pharmaciesRepo.getPharmacieById(pharmacieId);
      if (existing && existing.grossiste_habituel !== data.grossiste) {
        existing.grossiste_habituel = data.grossiste;
        await pharmaciesRepo.savePharmacie(existing);
      }
    }

    // Vérifier si cette pharmacie a déjà été visitée aujourd'hui
    if (visitedPharmIdsToday.has(pharmacieId) && !data.id) {
      showToast({ message: 'Cette pharmacie a déjà été visitée aujourd’hui !', type: 'error' });
      return;
    }

    // B. Enregistrement de la visite
    await pharmaciesRepo.saveVisite({
      id: data.id,
      pharmacie_id: pharmacieId,
      date_visite: data.date_visite,
      nom: data.nom,
      secteur: data.secteur,
      grossiste: data.grossiste,
      disponibilites: data.disponibilites || {},
      observation: data.observation || ''
    });

    showToast({ message: 'Visite pharmacie enregistrée', type: 'success' });
    form.reset();
    searchInput.value = '';
    clearBtn.style.display = 'none';
    await refreshAll();
  }

  /**
   * Recharge la liste des visites et l'annuaire des pharmacies.
   */
  async function refreshAll() {
    // 1. Produits AURA pour les libellés et couleurs
    const db = await getLocalDb();
    const produits = await db.getAll(TABLES.PRODUITS);
    allProduitsMap.clear();
    for (const p of produits) {
      allProduitsMap.set(p.id, p);
    }

    // 2. Liste des pharmacies pour l'autocomplétion
    allPharmacies = await pharmaciesRepo.getAllPharmacies();

    // 3. Visites pharmacies du jour
    const visites = await pharmaciesRepo.getVisitesByDate(currentDate);
    visites.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    visitedPharmIdsToday.clear();
    for (const v of visites) {
      if (v.pharmacie_id) visitedPharmIdsToday.add(v.pharmacie_id);
    }

    countEl.textContent = visites.length;

    visitsListEl.innerHTML = '';
    if (visites.length === 0) {
      visitsListEl.appendChild(createEmptyState({
        title: 'Aucune visite pharmacie aujourd’hui',
        description: 'Remplissez le formulaire ci-dessus pour ajouter votre premier relevé de stocks et rotations.'
      }));
      return;
    }

    for (const v of visites) {
      const card = document.createElement('div');
      card.className = 'visit-card';

      // Afficher uniquement les produits DISPONIBLES (dispo = true)
      let dispoChipsHtml = '';
      if (v.disponibilites && typeof v.disponibilites === 'object') {
        const dispoItems = [];
        for (const [pId, info] of Object.entries(v.disponibilites)) {
          if (info && info.dispo) {
            const prod = allProduitsMap.get(pId);
            const pNom = prod ? prod.nom : 'Produit';
            const hex = prod && prod.couleur ? (prod.couleur.startsWith('#') ? prod.couleur : `#${prod.couleur}`) : '#007AFF';
            const rotLabel = info.rot ? ` (ROT: ${escapeHtml(info.rot)})` : '';
            dispoItems.push(`
              <span style="font-size: 11px; font-weight: 700; background: ${hex}20; color: ${hex}; border: 1px solid ${hex}40; padding: 2px 8px; border-radius: 999px;">
                ${escapeHtml(pNom)}${rotLabel}
              </span>
            `);
          }
        }

        if (dispoItems.length > 0) {
          dispoChipsHtml = `
            <div style="margin: 6px 0;">
              <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px; text-transform: uppercase;">Produits disponibles :</div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">${dispoItems.join('')}</div>
            </div>
          `;
        } else {
          dispoChipsHtml = `<div style="font-size: 12px; color: var(--danger); font-weight: 600; margin: 4px 0;">Rupture totale (aucun produit AURA disponible)</div>`;
        }
      }

      card.innerHTML = `
        <div class="visit-card-header">
          <div>
            <div class="visit-card-name">${escapeHtml(v.nom)}</div>
            <div class="visit-card-meta">
              <span><b>Grossiste :</b> ${escapeHtml(v.grossiste || 'N/A')}</span>
              ${v.secteur ? `<span>· ${escapeHtml(v.secteur)}</span>` : ''}
            </div>
          </div>
        </div>

        ${dispoChipsHtml}
        ${v.observation ? `<div class="visit-card-obs" style="margin-top: 6px;">${escapeHtml(v.observation)}</div>` : ''}

        <div class="visit-card-actions">
          <button type="button" class="btn-edit btn btn-sm btn-secondary" style="padding: 4px 10px;">Modifier</button>
          <button type="button" class="btn-del btn btn-sm btn-danger" style="padding: 4px 10px;">Supprimer</button>
        </div>
      `;

      // Modifier
      card.querySelector('.btn-edit').addEventListener('click', () => {
        form.loadVisiteForEdit(v);
        window.scrollTo({ top: form.element.offsetTop - 20, behavior: 'smooth' });
      });

      // Supprimer
      card.querySelector('.btn-del').addEventListener('click', async () => {
        await pharmaciesRepo.deleteVisite(v.id);
        await refreshAll();

        showToast({
          message: `Visite de la pharmacie ${v.nom} supprimée`,
          type: 'info',
          actionLabel: 'Annuler',
          onAction: async () => {
            await pharmaciesRepo.restoreVisite(v.id);
            await refreshAll();
            showToast({ message: 'Visite pharmacie restaurée', type: 'success' });
          }
        });
      });

      visitsListEl.appendChild(card);
    }
  }

  // Écouteur pour rafraîchir en temps réel
  events.on('data-changed', (e) => {
    if (e.table === TABLES.PHARMACIES || e.table === TABLES.VISITES_PHARMACIES || e.table === TABLES.PRODUITS) {
      refreshAll();
    }
  });

  // Chargement initial
  refreshAll();
}
