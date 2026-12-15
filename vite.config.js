import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Relativni `base: './'` zagotavlja delovanje tako na GitHub Pages (/<repo>/)
// kot na lastni domeni, Vercelu ali Netlifyju brez dodatnih nastavitev.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    sourcemap: false
  }
});
