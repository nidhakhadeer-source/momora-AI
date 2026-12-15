import { ToastViewport } from '@/components'
import { AppRouter } from '@/routes'
import { AuthProvider, ThemeProvider, ToastProvider } from '@/store'

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}

export default App
