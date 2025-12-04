/**
 * Utilitaires communs
 */

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Fusionner les classes Tailwind intelligemment
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Formater une date
 */
export function formatDate(date, format = 'full') {
  if (!date) return 'N/A';
  
  const d = new Date(date);
  
  if (format === 'full') {
    return d.toLocaleString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  
  if (format === 'short') {
    return d.toLocaleString('fr-FR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  
  if (format === 'time') {
    return d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  
  return d.toLocaleDateString('fr-FR');
}

/**
 * Formater un temps relatif ("il y a 5 minutes")
 */
export function formatRelativeTime(date) {
  if (!date) return 'N/A';
  
  const now = new Date();
  const then = new Date(date);
  const seconds = Math.floor((now - then) / 1000);
  
  if (seconds < 60) return 'À l\'instant';
  if (seconds < 3600) return `Il y a ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `Il y a ${Math.floor(seconds / 3600)} h`;
  return `Il y a ${Math.floor(seconds / 86400)} j`;
}

/**
 * Obtenir la couleur selon le score de propreté
 */
export function getCleanlinessColor(score) {
  if (score >= 80) return 'text-clean';
  if (score >= 60) return 'text-moderate';
  if (score >= 40) return 'text-dirty';
  return 'text-critical';
}

/**
 * Obtenir le badge de statut
 */
export function getStatusBadge(status) {
  const badges = {
    active: 'status-active',
    inactive: 'status-inactive',
    error: 'status-error',
  };
  return badges[status] || badges.inactive;
}

/**
 * Obtenir la couleur de sévérité
 */
export function getSeverityColor(severity) {
  const colors = {
    low: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  return colors[severity] || colors.low;
}

/**
 * Générer une couleur aléatoire
 */
export function randomColor() {
  const colors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', 
    '#f59e0b', '#06b6d4', '#f97316', '#84cc16'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Télécharger un fichier
 */
export function downloadFile(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Copier dans le presse-papier
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy:', err);
    return false;
  }
}

/**
 * Debounce function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
