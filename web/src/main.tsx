import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { router } from './app/router'
import { KakaoInAppNotice } from './components/KakaoInAppNotice'
import { OfflineBanner } from './components/OfflineBanner'
import { UpdateToast } from './components/UpdateToast'
import { AuthProvider } from './features/auth/AuthProvider'
import { applySavedBackground } from './lib/theme'
import './styles/tokens.css'
import './styles/global.css'

// 고른 배경색을 화면이 뜨기 전에 먼저 칠해요.
applySavedBackground()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OfflineBanner />
        <RouterProvider router={router} />
        <UpdateToast />
        <KakaoInAppNotice />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
