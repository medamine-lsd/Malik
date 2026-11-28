/**
 * bottom-nav.js — Barre de navigation mobile flottante à 4 onglets.
 * Utilise des icônes vectorielles SVG épurées et professionnelles (sans aucun emoji).
 * Reçoit : { activeTab, onTabChange, badges: { medecins, pharmacies } }.
 * Renvoie : L'élément HTML de la barre de navigation avec écouteurs de clic.
 */

const ICONS = {
  medecins: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 4v5a4 4 0 0 0 8 0V4"/>
      <path d="M8 13v3a4 4 0 0 0 4 4h1a4 4 0 0 0 4-4v-3"/>
      <circle cx="17" cy="10" r="2"/>
    </svg>
  `,
  pharmacies: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="5"/>
      <path d="M12 8v8"/>
      <path d="M8 12h8"/>
    </svg>
  `,
  rapport: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 3v18h18"/>
      <path d="M18 17V9"/>
      <path d="M13 17V5"/>
      <path d="M8 17v-3"/>
    </svg>
  `,
  reglages: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  `
};

export function createBottomNav({
  activeTab = 'medecins',
  onTabChange = null,
  badges = { medecins: 0, pharmacies: 0 },
  showAdminTab = false
} = {}) {
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';

  const allTabs = [
    { id: 'medecins', label: 'Médecins', iconSvg: ICONS.medecins },
    { id: 'pharmacies', label: 'Pharmacie', iconSvg: ICONS.pharmacies },
    { id: 'rapport', label: 'Rapport', iconSvg: ICONS.rapport },
    { id: 'reglages', label: 'Réglages', iconSvg: ICONS.reglages }
  ];

  let currentTab = activeTab;
  let adminVisible = showAdminTab;

  function render() {
    nav.innerHTML = '';
    const visibleTabs = adminVisible ? allTabs : allTabs.filter(t => t.id !== 'reglages');

    for (const t of visibleTabs) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `nav-item ${t.id === currentTab ? 'active' : ''}`;
      item.setAttribute('data-tab', t.id);

      const count = badges[t.id] || 0;
      const badgeHtml = count > 0 ? `<span class="nav-badge">${count}</span>` : '';

      item.innerHTML = `
        <span class="nav-icon">${t.iconSvg}</span>
        <span class="nav-label">${t.label}</span>
        ${badgeHtml}
      `;

      item.addEventListener('click', () => {
        if (currentTab !== t.id) {
          currentTab = t.id;
          render();
          if (typeof onTabChange === 'function') {
            onTabChange(t.id);
          }
        }
      });

      nav.appendChild(item);
    }
  }

  render();

  return {
    element: nav,
    setActiveTab: (tabId) => {
      currentTab = tabId;
      render();
    },
    setBadge: (tabId, count) => {
      badges[tabId] = count;
      render();
    },
    setAdminTabVisible: (visible) => {
      adminVisible = Boolean(visible);
      render();
    }
  };
}
