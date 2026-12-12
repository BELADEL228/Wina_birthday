import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', 'three'],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      '@react-three/fiber',
      'three',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/loaders/FontLoader.js',
      'three/addons/geometries/TextGeometry.js',
      'three/addons/lights/RectAreaLightUniformsLib.js',
      'gsap',
      'gsap/ScrollTrigger',
      'qrcode.react',
    ],
  },
  server: {
    host: true,
  },
})
