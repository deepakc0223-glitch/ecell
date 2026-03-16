import { useState, useEffect } from 'react'
import { listenToSlots, listenToRegistrations, registerTeam } from '../../firebase/firestore'
import { db, auth } from '../../firebase'
import { doc, getDoc } from 'firebase/firestore'
import { useAuthState } from '../../hooks/useAuthState'

export default function Register() {
  const [slots, setSlots] = useState([])
  const [popup, setPopup] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [registrations, setRegistrations] = useState([])
  const [profile, setProfile] = useState(null)
  
  const { user } = useAuthState()

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        const docRef = doc(db, 'users', user.uid)
        const docSnap = await getDoc(docRef)
        if (docSnap.exists()) {
          setProfile(docSnap.data())
        }
      } else {
        setProfile(null)
      }
    }
    fetchProfile()
  }, [user])

  useEffect(() => {
    const unsub1 = listenToSlots(setSlots)
    const unsub2 = listenToRegistrations(setRegistrations)
    return () => { unsub1(); unsub2() }
  }, [])

  const getMyStatus = (slotId) => {
    if (!profile) return null
    const reg = registrations.find(
      r => r.slotId === slotId && r.email === profile.email
    )
    if (!reg) return null
    if (reg.done) return 'done'
    if (reg.checkedIn) return 'checkedIn'
    return reg.status
  }

  const handleConfirmRegistration = async () => {
    if (!profile) return
    setError('')
    setLoading(true)
    try {
      const slot = slots.find(s => s.id === popup)
      await registerTeam({
        teamName: profile.teamName,
        email: profile.email,
        slotId: popup,
        mentorName: slot?.mentorName || '',
        companyName: slot?.companyName || '',
        roomNumber: slot?.roomNumber || '',
        status: 'pending',
        checkedIn: false,
        done: false,
        leaderName: profile.leaderName || 'N/A', // backwards compatibility or hidden
        phone: profile.phone || 'N/A'
      })
      setSuccess(`Successfully registered for ${slot?.mentorName}!`)
      setPopup(null)
      setTimeout(() => setSuccess(''), 4000)
    } catch (err) {
      setError('Registration failed. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div>
      {success && (
        <div style={{
          background: '#dcfce7',
          color: '#16a34a',
          padding: '14px 18px',
          borderRadius: '10px',
          marginBottom: '20px',
          fontWeight: 600,
          fontSize: '14px'
        }}>
          🎉 {success}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 'clamp(16px, 3vw, 32px)'
      }}>
        {slots.length === 0 ? (
          <div style={{
            gridColumn: '1/-1',
            textAlign: 'center',
            padding: '80px 20px',
            background: 'white',
            borderRadius: '20px',
            boxShadow: '0 6px 20px rgba(0,0,0,0.05)'
          }}>
            <div style={{fontSize: '40px', marginBottom: '12px'}}>⏳</div>
            <h3 style={{
              fontSize: '20px',
              marginBottom: '8px',
              color: '#1e293b'
            }}>
              No mentorship slots available yet
            </h3>
            <p style={{color: '#64748b'}}>
              New sessions will appear here once mentors publish them.
            </p>
          </div>
        ) : (
          slots.map(slot => (
            <SlotCard
              key={slot.id}
              slot={slot}
              onRequest={() => setPopup(slot.id)}
              status={getMyStatus(slot.id)}
            />
          ))
        )}
      </div>

      {popup && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            padding: '32px',
            width: '100%',
            maxWidth: '400px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            textAlign: 'center'
          }}>
            <div style={{fontSize: '40px', marginBottom: '16px'}}>🚀</div>
            <h2 style={{fontSize: '22px', fontWeight: 800, color: '#111827', marginBottom: '8px'}}>
              Confirm Registration
            </h2>
            <p style={{color: '#64748b', fontSize: '15px', marginBottom: '24px', lineHeight: '1.5'}}>
              You are about to request a session with <br/>
              <strong style={{color: '#1dbb54'}}>{slots.find(s => s.id === popup)?.mentorName}</strong>. <br/>
              Your team <strong>({profile?.teamName})</strong> details will be sent to the admin.
            </p>

            {error && <p style={{color: '#ef4444', fontSize: '13px', marginBottom: '16px'}}>{error}</p>}

            <div style={{display: 'flex', gap: '12px'}}>
              <button
                onClick={handleConfirmRegistration}
                disabled={loading}
                style={{
                  flex: 2,
                  padding: '14px',
                  background: '#1dbb54',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '15px',
                  cursor: 'pointer',
                  opacity: loading ? 0.7 : 1,
                  boxShadow: '0 4px 12px rgba(29, 187, 84, 0.2)'
                }}
              >
                {loading ? 'Submitting...' : 'Yes, Confirm!'}
              </button>
              <button
                onClick={() => setPopup(null)}
                style={{
                  flex: 1,
                  padding: '14px',
                  background: '#f3f4f6',
                  color: '#4b5563',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '15px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SlotCard({ slot, onRequest, status }) {
  const [hovered, setHovered] = useState(false)

  const getBadge = () => {
    if (!status) return null
    const map = {
      pending: { label: '⏳ PENDING', bg: '#fef9c3', text: '#854d0e' },
      approved: { label: '✅ APPROVED', bg: '#dcfce7', text: '#16a34a' },
      rejected: { label: '❌ REJECTED', bg: '#fee2e2', text: '#991b1b' },
      checkedIn: { label: '📍 CHECKED IN', bg: '#dbeafe', text: '#1d4ed8' },
      done: { label: '✔️ DONE', bg: '#f3f4f6', text: '#64748b' }
    }
    const b = map[status] || { label: status, bg: '#f3f4f6', text: '#64748b' }
    return (
      <div style={{
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '11px',
        fontWeight: 800,
        background: b.bg,
        color: b.text,
        marginBottom: '10px',
        display: 'inline-block'
      }}>
        {b.label}
      </div>
    )
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: '#ffffff',
        borderRadius: '24px',
        padding: 'clamp(20px, 4vw, 32px)',
        boxShadow: hovered
          ? '0 20px 50px rgba(0,0,0,0.12)'
          : '0 6px 20px rgba(0,0,0,0.06)',
        border: '1px solid #e5e7eb',
        position: 'relative',
        transition: 'all 0.25s ease',
        transform: hovered ? 'translateY(-6px)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      <div style={{
        position: 'absolute',
        top: '18px',
        right: '20px',
        display: 'flex',
        gap: '12px'
      }}>
        {slot.linkedinLink && (
          <a
            href={slot.linkedinLink}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              color: '#4f46e5',
              fontSize: '16px',
              textDecoration: 'none'
            }}
          >
            in
          </a>
        )}
        {slot.websiteLink && (
          <a
            href={slot.websiteLink}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              color: '#4f46e5',
              fontSize: '16px',
              textDecoration: 'none'
            }}
          >
            🌐
          </a>
        )}
      </div>

      <div style={{
        display: 'flex',
        gap: '16px',
        alignItems: 'flex-start',
        marginBottom: '20px'
      }}>
        <img
          src={slot.photoUrl ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              slot.mentorName || 'Mentor'
            )}&background=1dbb54&color=fff&size=256`
          }
          alt={slot.mentorName}
          style={{
            width: '90px',
            height: '90px',
            borderRadius: '14px',
            objectFit: 'cover',
            border: '3px solid #1dbb54',
            flexShrink: 0
          }}
        />

        <div style={{
          flex: 1,
          padding: '14px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #f8fafc, #f0fdf4)'
        }}>
          <h3 style={{
            fontSize: 'clamp(18px, 2.5vw, 24px)',
            fontWeight: 800,
            color: '#111827',
            marginBottom: '4px',
            letterSpacing: '-0.3px'
          }}>
            {slot.mentorName}
          </h3>
          <p style={{
            fontSize: 'clamp(13px, 1.5vw, 15px)',
            fontWeight: 700,
            color: '#1dbb54',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {slot.companyName}
          </p>
          <p style={{
            fontSize: '11px',
            fontWeight: 800,
            color: '#64748b',
            textTransform: 'uppercase',
            letterSpacing: '0.8px',
            marginTop: '4px'
          }}>
            Room {slot.roomNumber}
          </p>
        </div>
      </div>

      {slot.bio && (
        <p style={{
          fontSize: '13px',
          color: '#475569',
          lineHeight: '1.6',
          marginBottom: '20px'
        }}>
          {slot.bio.length > 140
            ? slot.bio.substring(0, 140) + '...'
            : slot.bio}
        </p>
      )}

      {getBadge()}

      <button
        onClick={onRequest}
        disabled={!!status && status !== 'rejected'}
        style={{
          width: '100%',
          padding: '13px',
          borderRadius: '14px',
          border: 'none',
          background: status && status !== 'rejected' 
            ? '#f3f4f6' 
            : '#1dbb54',
          color: status && status !== 'rejected' ? '#9ca3af' : 'white',
          fontWeight: 600,
          fontSize: '15px',
          cursor: status && status !== 'rejected' ? 'not-allowed' : 'pointer',
          transition: 'opacity 0.2s'
        }}
      >
        {status && status !== 'rejected' ? 'Already Requested' : 'Request Slot'}
      </button>
    </div>
  )
}
