import { Routes, Route, Link, Navigate } from 'react-router-dom'
import './App.css'
import MarketingAnalytics from './pages/MarketingAnalytics'

function App() {
  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-container">
          <Link to="/" className="nav-logo">
            Marketing Analytics
          </Link>
          <div className="nav-links">
            <Link to="/analytics" className="nav-link">
              Analytics Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Navigate to="/analytics" replace />} />
        <Route path="/analytics" element={<MarketingAnalytics />} />
      </Routes>
    </div>
  )
}

export default App
