/**
 * empty-state.js — Affiche un visuel clair lorsqu'une liste est vide.
 * Design sobre et épuré avec icône vectorielle minimaliste.
 * Reçoit : { icon, title, description, actionButton }.
 * Renvoie : Un élément HTML centré et discret.
 */
import { escapeHtml } from '../core/text.js';

const DEFAULT_SVG = `
  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); opacity: 0.6;">
    <rect x="2" y="4" width="20" height="16" rx="3"/>
    <path d="M7 10h10M7 14h6"/>
  </svg>
`;

export function createEmptyState({
  icon = null,
  title = '',
  description = '',
  actionButton = null
} = {}) {
  const cont = document.createElement('div');
  cont.className = 'empty-state';

  const iconMarkup = icon ? icon : DEFAULT_SVG;

  cont.innerHTML = `
    <div class="empty-state-icon">${iconMarkup}</div>
    ${title ? `<div style="font-weight: 700; font-size: 15px; margin-bottom: 4px; color: var(--text-main);">${escapeHtml(title)}</div>` : ''}
    <div class="empty-state-text">${escapeHtml(description)}</div>
  `;

  if (actionButton instanceof HTMLElement) {
    actionButton.style.marginTop = '16px';
    cont.appendChild(actionButton);
  }

  return cont;
}
