// Thème 3D par niveau : les 8 niveaux ont leur propre décor d'époque (aucun thème provisoire).

import type { LevelId } from '../../engine';
import type { Theme, ThemeId } from '../types';
import { eurozoneTheme } from './eurozone';
import { france1945Theme } from './france1945';
import { france1983Theme } from './france1983';
import { germanyTheme } from './germany';
import { japanTheme } from './japan';
import { romeTheme } from './rome';
import { ukTheme } from './uk';
import { usTheme } from './us';

export const THEMES: Record<ThemeId, Theme> = {
  rome: romeTheme,
  germany: germanyTheme,
  france1945: france1945Theme,
  uk: ukTheme,
  us: usTheme,
  france1983: france1983Theme,
  japan: japanTheme,
  eurozone: eurozoneTheme,
};

export const THEME_OF_LEVEL: Record<LevelId, ThemeId> = {
  rome: 'rome',
  germany: 'germany',
  france1945: 'france1945',
  uk: 'uk',
  us: 'us',
  france1983: 'france1983',
  japan: 'japan',
  eurozone: 'eurozone',
};

export const themeFor = (level: LevelId): Theme => THEMES[THEME_OF_LEVEL[level]];
