// PWA 아이콘 만들기: npm run icons
// public/logo.svg 하나로 홈 화면 아이콘, 아이폰 아이콘, favicon을 만들어요.
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const background = '#E8EFDA'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background } },
  },
  images: ['public/logo.svg'],
})
