import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Zones from './pages/Zones'
import Cameras from './pages/Cameras'
import History from './pages/History'
import CameraLive from './pages/CameraLive'
import WebcamDetection from './pages/WebcamDetection'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="zones" element={<Zones />} />
        <Route path="cameras" element={<Cameras />} />
        <Route path="camera/:id" element={<CameraLive />} />
        <Route path="webcam" element={<WebcamDetection />} />
        <Route path="history" element={<History />} />
      </Route>
    </Routes>
  )
}

export default App
