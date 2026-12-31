import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // 로컬 개발 서버 프록시 대상.
  // client 의 baseURL 이 '/api'(프록시)일 때만 사용되므로, 클라이언트가 직접 호출하는
  // VITE_API_BASE_URL 과 분리한다. (VITE_API_BASE_URL 은 하위호환 폴백)
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || env.VITE_API_BASE_URL || 'http://localhost:8080'
  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: {
        // 서버리스 메트릭 함수는 vite가 못 띄운다 -> scripts/metrics-dev-server.mjs 로 띄우고
        // 이 env를 줄 때만 그쪽으로 보낸다. ('/api' 보다 먼저 등록해야 먼저 매칭됨)
        ...(env.VITE_METRICS_PROXY_TARGET && {
          '/api/metrics': { target: env.VITE_METRICS_PROXY_TARGET, changeOrigin: true },
        }),
        // beta 프로필은 baseURL 이 '/api-beta' → 배포의 vercel.json rewrite 와 동일하게
        // 로컬에서도 프록시 대상으로 전달한다. (더 구체적인 prefix 를 먼저 등록)
        '/store-images-beta': {
          target: 'https://moree-dev-uploads.s3.ap-northeast-2.amazonaws.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/store-images-beta/, ''),
        },
        '/store-images': {
          target: 'https://moree-release-uploads.s3.ap-northeast-2.amazonaws.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/store-images/, ''),
        },
        '/api-beta': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api-beta/, ''),
        },
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
