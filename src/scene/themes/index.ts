// Thème 3D par niveau. Étape 4A : Rome, Allemagne, États-Unis sont complets ; les 5 autres niveaux héritent
// temporairement du thème le plus proche (étape 4B : thèmes dédiés).

import type { LevelId } from '../../engine';
import type { Theme, ThemeId } from '../types';
import { germanyTheme } from './germany';
import { romeTheme } from './rome';
import { usTheme } from './us';

export const THEMES: Record<ThemeId, Theme> = { rome: romeTheme, germany: germanyTheme, us: usTheme };

export const THEME_OF_LEVEL: Record<LevelId, ThemeId> = {
  rome: 'rome',
  germany: 'germany',
  france1945: 'germany', // reconstruction, briques et usines (provisoire)
  uk: 'us', // ville moderne d'après-guerre (provisoire)
  us: 'us',
  france1983: 'us',
  japan: 'us',
  eurozone: 'us',
};

export const themeFor = (level: LevelId): Theme => THEMES[THEME_OF_LEVEL[level]];
