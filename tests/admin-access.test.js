import { describe, it, expect } from 'vitest';

describe('Accès Administrateur Constructeur — Masquage et déverrouillage', () => {
  const ALL_TABS = [
    { id: 'medecins', label: 'Médecins' },
    { id: 'pharmacies', label: 'Pharmacie' },
    { id: 'rapport', label: 'Rapport' },
    { id: 'reglages', label: 'Réglages' }
  ];

  function getVisibleTabs(isAdmin) {
    return isAdmin ? ALL_TABS : ALL_TABS.filter(t => t.id !== 'reglages');
  }

  it('masque formellement l’onglet Réglages par défaut pour le client', () => {
    const clientTabs = getVisibleTabs(false);
    // Le client ne doit voir que 3 onglets (Médecins, Pharmacie, Rapport)
    expect(clientTabs.length).toBe(3);

    const tabIds = clientTabs.map(t => t.id);
    expect(tabIds).toEqual(['medecins', 'pharmacies', 'rapport']);
    expect(tabIds).not.toContain('reglages');
  });

  it('affiche l’onglet Réglages lorsque le mode constructeur est déverrouillé', () => {
    // Mode constructeur activé
    const adminTabs = getVisibleTabs(true);
    expect(adminTabs.length).toBe(4);
    const tabIds = adminTabs.map(t => t.id);
    expect(tabIds).toContain('reglages');
  });

  it('valide uniquement le code PIN constructeur 077566', () => {
    const CORRECT_PIN = '077566';

    function checkPin(pin) {
      return String(pin).trim() === CORRECT_PIN;
    }

    expect(checkPin('077566')).toBe(true);
    expect(checkPin(' 077566 ')).toBe(true);
    expect(checkPin('123456')).toBe(false);
    expect(checkPin('000000')).toBe(false);
    expect(checkPin('')).toBe(false);
  });
});
