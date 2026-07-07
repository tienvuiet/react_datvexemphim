import { Outlet } from 'react-router-dom'
import './App.css'
import ScrollToTop from './components/LoadOnTop/ScrollToTop'
import './index.css'


function App() {
  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  )
}

export default App