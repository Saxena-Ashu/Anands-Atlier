import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
export default defineConfig({plugins:[react()],optimizeDeps:{include:['google-libphonenumber'],force:true},server:{headers:{'Cache-Control':'no-store'},watch:{usePolling:true,interval:500},proxy:{'/api':'http://127.0.0.1:3001'}}})
