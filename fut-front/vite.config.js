import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import viteCompression from 'vite-plugin-compression'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'

console.log('== node版本 ==', process.version)

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const build = {
    rollupOptions: {
      output: {
        manualChunks: {
          // vendor: ['vue', 'vue-router', 'pinia', 'axios', 'js-cookie', 'jsencrypt']
          vendor: ['vue', 'vue-router', 'pinia', 'axios', 'jsencrypt']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }

  console.log('== 运行环境 ==', mode, env.VITE_APP_BASE_API)

  if (mode === 'development') {
    build.reportCompressedSize = false
  }

  return {
    base: env.VITE_APP_BASE_API, // 打包后域名访问打开
    server: {
      host: true,
      port: 2001,
      strictPort: false,
      open: true,
      proxy: {
        '/api': {
          target: env.VITE_APP_BASE_API,
          changeOrigin: true
        }
      }
    },
    plugins: [
      vue(),
      viteCompression({
        threshold: 1024  
      }),
      createSvgIconsPlugin({
        iconDirs: [path.resolve(process.cwd(), 'src/assets/svgIcons')],
        iconName: 'icon-[dir]-[name]'
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      },
      extensions: ['.js', '.vue', '.json']
    },
    build
  }
})
