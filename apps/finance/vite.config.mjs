import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local dev/preview serves at '/', GitHub Pages project site at '/RRich/'
// (workflow sets VITE_BASE=/RRich/). Path-based routing + prerendered shells
// (scripts/gen-path-shells.mjs) mirror Schemarick's production setup.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
});
