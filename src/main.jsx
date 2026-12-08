import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { AdminProvider } from './context/AdminContext'
import { I18nProvider } from './context/I18nContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <AdminProvider>
            <App />
            <Toaster
              position="top-right"
              toastOptions={{
                style: { borderRadius: '999px', background: '#141415', color: '#f2f2f0', border: '1px solid rgba(255,255,255,.08)', fontSize: '13px' },
                success: { iconTheme: { primary: '#a8d5a2', secondary: '#0b0b0c' } },
                error:   { iconTheme: { primary: '#f08a98', secondary: '#0b0b0c' } },
              }}
            />
          </AdminProvider>
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>
)
