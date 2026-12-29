// @ts-check
import { defineConfig } from 'astro/config';

// 배포 주소와 하위 경로는 환경변수로 받는다 (GitHub Pages 프로젝트 주소 대응).
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
