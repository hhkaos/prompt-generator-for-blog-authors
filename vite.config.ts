import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// GitHub Pages serves this app from /<repo-name>/, see SPEC.md §3.
export default defineConfig({
  base: '/prompt-generator-for-blog-authors/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
