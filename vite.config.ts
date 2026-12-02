import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' works on GitHub Pages for any repository name.
// The site uses "#" web addresses (HashRouter) so page refreshes never break on GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
})
