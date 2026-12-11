import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// Offline reload is available after one successful production load over
// HTTPS (or localhost). Development servers are intentionally not cached.
if(import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext){
  navigator.serviceWorker.register(new URL('./sw.js',document.baseURI),{updateViaCache:'none'}).catch(error=>console.warn('Offline shell unavailable:',error.message))
}
