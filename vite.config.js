import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './', // GitHub Pages 하위 경로(/saram-im/)에서도 그대로 동작
  build: { outDir: 'docs' }, // GitHub Pages가 main 브랜치의 docs 폴더를 그대로 연다
  plugins: [react(), tailwindcss()],
  server: { port: process.env.PORT ? parseInt(process.env.PORT) : 5174 },
})
