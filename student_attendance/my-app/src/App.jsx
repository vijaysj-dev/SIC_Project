import { useState } from 'react'
import './App.css'
import StudentPortal from './pages/StudentPortal'
import StudentRegister from "./pages/StudentRegister";

function App() {
  const [showPortal, setShowPortal] = useState(false)
  const [openRegister, setOpenRegister] = useState(false);
  if (showPortal) {
    return <StudentPortal />
  } 


  if (openRegister) {
    return <StudentRegister />;
  }


  return (
    <>
      <section id="center">
        
        {/* Hero */}
        <div className="hero">
          <div className="hero-emoji">🙋</div>
        </div>

        {/* Content */}
        <div className="content">
          <h1>Attendance made easy</h1>
          <p className="subtitle">
            Seamless, fast and secure attendance using live camera verification
          </p>

          <div className="button-group">
          <button
          className="attendance-btn"
          onClick={() => setShowPortal(true)}
          >
            <span className="btn-text">Mark Attendance</span>
            <span className="btn-icon">📷</span>
          </button>

  <button className="attendance-btn"
  onClick={()=>  setOpenRegister(true)}
  
  >
    <span className="btn-text">Register Yourself</span>
    <span className="btn-icon">✍️</span>
  </button>
</div>
        </div>

      </section>
    </>
  )
}

export default App