import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base` : chemin public du site.
// - Par défaut './' (chemins relatifs) : fonctionne sur GitHub Pages quel que soit le nom du dépôt.
// - Le workflow de déploiement fixe VITE_BASE=/<nom-du-dépôt>/ ; en local, rien à faire.
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
