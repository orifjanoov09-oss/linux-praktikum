import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { I18nProvider } from './i18n'
import { CourseGate } from './CourseGate'
import { StoreProvider } from './lib/store'
import { ToastProvider } from './ui/bits'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <I18nProvider>
        <CourseGate>
          <StoreProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </StoreProvider>
        </CourseGate>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
)
