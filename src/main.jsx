import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import { analytics } from '@/lib/analytics'
import { initVersionGuard } from '@/lib/versionGuard'

initVersionGuard()

// Guard against browser extensions / Google Translate mutating text nodes managed by React/Radix
if (typeof Node === 'function' && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild
  Node.prototype.removeChild = function (child) {
    if (child && child.parentNode !== this) {
      if (console && console.warn) {
        console.warn('Skipped removeChild for externally moved DOM node', child, this)
      }
      return child
    }
    return originalRemoveChild.apply(this, arguments)
  }

  const originalInsertBefore = Node.prototype.insertBefore
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      if (console && console.warn) {
        console.warn('Skipped insertBefore for externally moved reference node', referenceNode, this)
      }
      return newNode
    }
    return originalInsertBefore.apply(this, arguments)
  }
}

// Initializes only providers whose VITE_* IDs are configured for this environment.
analytics.init()

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
