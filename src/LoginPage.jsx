import { createContext, useContext, useEffect, useState } from 'react'
import { frontDeskCodeError, frontDeskSessionRemainingMs, isFrontDeskAuthed, setFrontDeskAuthed } from './deskAuth'
import './App.css'

const SESSION_ENDED = 'Signed out after 6 hours. Enter the front desk code to continue.'

const DeskLogoutContext = createContext(() => {})

export function useDeskLogout() {
  return useContext(DeskLogoutContext)
}

export function LoginGate({ children }) {
  const [authed, setAuthed] = useState(isFrontDeskAuthed)
  const [notice, setNotice] = useState('')

  function logout() {
    setFrontDeskAuthed(false)
    setNotice('')
    setAuthed(false)
  }

  useEffect(() => {
    if (!authed) return undefined

    function expireIfNeeded() {
      if (isFrontDeskAuthed()) return
      setNotice(SESSION_ENDED)
      setAuthed(false)
    }

    const timer = window.setTimeout(expireIfNeeded, frontDeskSessionRemainingMs())
    const interval = window.setInterval(expireIfNeeded, 60 * 1000)
    document.addEventListener('visibilitychange', expireIfNeeded)
    window.addEventListener('focus', expireIfNeeded)

    return () => {
      window.clearTimeout(timer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', expireIfNeeded)
      window.removeEventListener('focus', expireIfNeeded)
    }
  }, [authed])

  if (!authed) {
    return (
      <LoginPage
        notice={notice}
        onSuccess={() => {
          setFrontDeskAuthed(true)
          setNotice('')
          setAuthed(true)
        }}
      />
    )
  }

  return <DeskLogoutContext.Provider value={logout}>{children}</DeskLogoutContext.Provider>
}

export default function LoginPage({ onSuccess, notice = '' }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const message = frontDeskCodeError(code)
    if (message) {
      setError(message)
      return
    }
    onSuccess()
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="brand">
          <span className="lotus" aria-hidden="true">
            ❀
          </span>
          <div>
            <strong>Zura Brain</strong>
            <span className="sep">|</span>
            <span>Front Desk</span>
          </div>
        </div>
        <h1>Sign in</h1>
        {notice ? (
          <p className="login-error" role="status">
            {notice}
          </p>
        ) : null}
        <p className="login-lead">Enter the front desk code to open the desk. Sign-in lasts 6 hours.</p>
        <label className="staff-code-field">
          <span className="label-text">Front desk code</span>
          <input
            type="password"
            name="desk-code"
            autoComplete="current-password"
            autoFocus
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              if (error) setError('')
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'login-error' : undefined}
          />
        </label>
        {error ? (
          <p id="login-error" className="login-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn primary login-submit">
          Sign in
        </button>
      </form>
    </div>
  )
}
