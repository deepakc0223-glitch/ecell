import { useState, useEffect } from 'react'
import { auth, db } from '../../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useAuthState } from '../../hooks/useAuthState'
import Register from './Register'
import LiveStatus from './LiveStatus'
import Timetable from './Timetable'

export default function UserApp() {
  const { user } = useAuthState()
  const [activeTab, setActiveTab] = useState('register')
  const [profile, setProfile] = useState(null)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    
    if (user) {
      getDoc(doc(db, 'users', user.uid)).then(snap => {
        if (snap.exists()) setProfile(snap.data())
      })
    }

    return () => window.removeEventListener('resize', handleResize)
  }, [user])

  const safePaddingBottom = isMobile ? '80px' : '0'

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: safePaddingBottom }}>
      {/* Header Bar */}
      <div style={{
        background: '#ffffff',
        padding: '20px clamp(16px, 5vw, 40px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #e2e8f0',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(12px, 3vw, 24px)', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: 'clamp(20px, 4vw, 26px)', fontWeight: 900, color: '#000', letterSpacing: '-1px' }}>techstars_</span>
            </div>
            <h1 style={{
              color: '#1dbb54',
              fontSize: 'clamp(14px, 3vw, 18px)',
              fontWeight: 800,
              letterSpacing: '-0.5px',
              marginTop: '-2px'
            }}>
              Startup Weekend <span style={{ color: '#000' }}>Siliguri</span>
            </h1>
          </div>
          
          {profile && (
            <div style={{ 
              background: '#f1f5f9', 
              padding: '6px 16px', 
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
            }}>
              <p style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Team</p>
              <p style={{ fontSize: 'clamp(13px, 3vw, 15px)', fontWeight: 800, color: '#000' }}>{profile.teamName}</p>
            </div>
          )}
        </div>

        <button 
          onClick={() => signOut(auth)}
          style={{
            padding: '10px 20px',
            background: '#000',
            borderRadius: '10px',
            color: 'white',
            fontSize: '13px',
            fontWeight: 800,
            cursor: 'pointer',
            border: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            marginLeft: 'auto'
          }}
        >
          Logout
        </button>
      </div>

      {/* Navigation (Top for desktop, Bottom for mobile) */}
      <div style={{ 
        background: 'white', 
        borderBottom: isMobile ? 'none' : '1px solid #e2e8f0',
        borderTop: isMobile ? '1px solid #e2e8f0' : 'none',
        position: isMobile ? 'fixed' : 'sticky',
        bottom: isMobile ? 0 : 'auto',
        top: isMobile ? 'auto' : 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        boxShadow: isMobile ? '0 -4px 12px rgba(0,0,0,0.05)' : 'none',
        padding: isMobile ? '10px 16px' : '0'
      }}>
        <div style={{ 
          display: 'flex', 
          margin: '0 auto',
          maxWidth: isMobile ? '600px' : '100%',
        }}>
          {[
            { id: 'register', label: 'Register', icon: '📝' },
            { id: 'status', label: 'Live', icon: '🟢' },
            { id: 'timetable', label: 'Schedule', icon: '📅' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: isMobile ? '8px 0' : '16px 24px',
                border: 'none',
                background: activeTab === tab.id ? '#f0fdf4' : 'transparent',
                color: activeTab === tab.id ? '#1dbb54' : '#64748b',
                fontWeight: 800,
                fontSize: isMobile ? '10px' : '14px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isMobile ? '4px' : '10px',
                borderRadius: isMobile ? '12px' : '0',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: isMobile ? '20px' : '18px' }}>{tab.icon}</span>
              <span style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Page Content */}
      <div className="page-container" style={{ padding: '24px 12px' }}>
        {activeTab === 'register' && <Register />}
        {activeTab === 'status' && <LiveStatus />}
        {activeTab === 'timetable' && <Timetable />}
      </div>
    </div>
  )
}
