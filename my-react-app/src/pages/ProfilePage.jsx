import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import './ProfilePage.css'

const TEXT = {
  pageTitle: '\u4e2a\u4eba\u4e2d\u5fc3',
  profileSection: '\u57fa\u7840\u4fe1\u606f',
  passwordSection: '\u5bc6\u7801\u4fee\u6539',
  loading: '\u6570\u636e\u52a0\u8f7d\u4e2d...',
  profileSaved: '\u4fe1\u606f\u66f4\u65b0\u6210\u529f',
  passwordSaved: '\u5bc6\u7801\u5df2\u66f4\u65b0',
  fetchFailed: '\u65e0\u6cd5\u83b7\u53d6\u7528\u6237\u4fe1\u606f',
  updateFailed: '\u4fdd\u5b58\u5931\u8d25\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5',
  passwordFailed: '\u4fee\u6539\u5bc6\u7801\u5931\u8d25\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5',
  passwordMismatch: '\u65b0\u5bc6\u7801\u4e0e\u786e\u8ba4\u5bc6\u7801\u4e0d\u4e00\u81f4',
  passwordShort: '\u65b0\u5bc6\u7801\u81f3\u5c11\u9700\u8981 6 \u4e2a\u5b57\u7b26',
  passwordSame: '\u65b0\u5bc6\u7801\u9700\u8981\u4e0e\u65e7\u5bc6\u7801\u4e0d\u540c',
  passwordCodeRequired: '\u8bf7\u8f93\u5165\u9a8c\u8bc1\u7801',
  passwordNoPhone: '\u8bf7\u5148\u586b\u5199\u5df2\u7ed1\u5b9a\u7684\u624b\u673a\u53f7\u540e\u518d\u53d1\u9001\u9a8c\u8bc1\u7801',
  username: '\u7528\u6237\u540d',
  phone: '\u624b\u673a\u53f7',
  sex: '\u6027\u522b',
  idNumber: '\u8eab\u4efd\u8bc1\u53f7',
  save: '\u4fdd\u5b58',
  reload: '\u91cd\u65b0\u5237\u65b0',
  backHome: '\u8fd4\u56de\u9996\u9875',
  oldPassword: '\u539f\u5bc6\u7801',
  newPassword: '\u65b0\u5bc6\u7801',
  confirmPassword: '\u786e\u8ba4\u5bc6\u7801',
  code: '\u9a8c\u8bc1\u7801',
  sendCode: '\u53d1\u9001\u9a8c\u8bc1\u7801',
  resendAfter: '\u79d2\u540e\u53ef\u91cd\u53d1',
  codeSent: '\u9a8c\u8bc1\u7801\u5df2\u53d1\u9001'
}

const EMPTY_PROFILE = {
  username: '',
  phone: '',
  sex: '',
  idNumber: ''
}

const EMPTY_PASSWORD = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
  code: ''
}

function ProfilePage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [passwordForm, setPasswordForm] = useState({ ...EMPTY_PASSWORD })
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [codeCountdown, setCodeCountdown] = useState(0)
  const [codeSending, setCodeSending] = useState(false)
  const countdownRef = useRef(null)

  useEffect(() => {
    loadProfile()

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current)
      }
    }
  }, [])

  const loadProfile = async () => {
    setLoading(true)
    setMessage('')
    setError('')
    try {
      const res = await axios.get('/user/profile')
      if (res.data && res.data.code === 200) {
        const data = res.data.data || {}
        setProfile({
          username: data.username || '',
          phone: data.phone || '',
          sex: data.sex || '',
          idNumber: data.idNumber || ''
        })
      } else {
        const msg = (res.data && (res.data.message || res.data.msg)) || TEXT.fetchFailed
        setError(msg)
      }
    } catch (err) {
      console.error(err)
      setError(TEXT.fetchFailed)
    } finally {
      setLoading(false)
    }
  }

  const handleProfileChange = (field) => (event) => {
    const value = event.target.value
    setProfile((prev) => ({
      ...prev,
      [field]: value
    }))
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setSavingProfile(true)
    setMessage('')
    setError('')
    try {
      const res = await axios.put('/user/profile', profile)
      if (res.data && res.data.code === 200) {
        const data = res.data.data || {}
        sessionStorage.setItem('username', data.username || '')
        setProfile({
          username: data.username || '',
          phone: data.phone || '',
          sex: data.sex || '',
          idNumber: data.idNumber || ''
        })
        setMessage(TEXT.profileSaved)
      } else {
        const msg = (res.data && (res.data.message || res.data.msg)) || TEXT.updateFailed
        setError(msg)
      }
    } catch (err) {
      console.error(err)
      setError(TEXT.updateFailed)
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordFieldChange = (field) => (event) => {
    const value = event.target.value
    setPasswordForm((prev) => ({
      ...prev,
      [field]: value
    }))
  }

  const startCountdown = (duration = 60) => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
    }
    setCodeCountdown(duration)
    countdownRef.current = setInterval(() => {
      setCodeCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current)
          countdownRef.current = null
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleSendCode = async () => {
    const phone = (profile.phone || '').trim()
    setMessage('')
    setError('')
    if (!phone) {
      setError(TEXT.passwordNoPhone)
      return
    }

    setCodeSending(true)
    try {
      const params = new URLSearchParams()
      params.append('phone', phone)
      const res = await axios.post('/user/code', params)
      if (res.data && res.data.code === 200) {
        const codeValue = res.data.data || ''
        setMessage(codeValue ? `${TEXT.codeSent} (${codeValue})` : TEXT.codeSent)
        startCountdown(60)
      } else {
        const msg = (res.data && (res.data.message || res.data.msg)) || TEXT.passwordFailed
        setError(msg)
      }
    } catch (err) {
      console.error(err)
      setError(TEXT.passwordFailed)
    } finally {
      setCodeSending(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setChangingPassword(true)
    setMessage('')
    setError('')

    const trimmedOld = passwordForm.oldPassword.trim()
    const trimmedNew = passwordForm.newPassword.trim()
    const trimmedConfirm = passwordForm.confirmPassword.trim()
    const trimmedCode = passwordForm.code.trim()

    if (trimmedNew.length < 6) {
      setError(TEXT.passwordShort)
      setChangingPassword(false)
      return
    }
    if (trimmedOld === trimmedNew) {
      setError(TEXT.passwordSame)
      setChangingPassword(false)
      return
    }
    if (trimmedNew !== trimmedConfirm) {
      setError(TEXT.passwordMismatch)
      setChangingPassword(false)
      return
    }
    if (!trimmedCode) {
      setError(TEXT.passwordCodeRequired)
      setChangingPassword(false)
      return
    }
    if (!profile.phone || !profile.phone.trim()) {
      setError(TEXT.passwordNoPhone)
      setChangingPassword(false)
      return
    }

    try {
      const res = await axios.put('/user/password', {
        oldPassword: trimmedOld,
        newPassword: trimmedNew,
        code: trimmedCode
      })
      if (res.data && res.data.code === 200) {
        setMessage(TEXT.passwordSaved)
        setPasswordForm({ ...EMPTY_PASSWORD })
        if (countdownRef.current) {
          clearInterval(countdownRef.current)
          countdownRef.current = null
        }
        setCodeCountdown(0)
      } else {
        const msg = (res.data && (res.data.message || res.data.msg)) || TEXT.passwordFailed
        setError(msg)
      }
    } catch (err) {
      console.error(err)
      setError(TEXT.passwordFailed)
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-header-left">
          <button type="button" className="profile-back" onClick={() => navigate('/')}>
            {TEXT.backHome}
          </button>
          <h1>{TEXT.pageTitle}</h1>
        </div>
        <div className="profile-header-actions">
          <button type="button" className="profile-reload" onClick={loadProfile} disabled={loading || savingProfile}>
            {TEXT.reload}
          </button>
        </div>
      </div>

      {message && <div className="profile-alert success">{message}</div>}
      {error && <div className="profile-alert error">{error}</div>}

      {loading ? (
        <div className="profile-loading-block">{TEXT.loading}</div>
      ) : (
        <div className="profile-content">
          <section className="profile-card">
            <h2>{TEXT.profileSection}</h2>
            <form className="profile-form" onSubmit={handleProfileSubmit}>
              <label className="profile-field">
                <span>{TEXT.username}</span>
                <input
                  type="text"
                  value={profile.username}
                  onChange={handleProfileChange('username')}
                  required
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.phone}</span>
                <input
                  type="text"
                  value={profile.phone}
                  onChange={handleProfileChange('phone')}
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.sex}</span>
                <input
                  type="text"
                  value={profile.sex}
                  onChange={handleProfileChange('sex')}
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.idNumber}</span>
                <input
                  type="text"
                  value={profile.idNumber}
                  onChange={handleProfileChange('idNumber')}
                />
              </label>
              <div className="profile-actions">
                <button type="submit" className="profile-primary" disabled={savingProfile}>
                  {TEXT.save}
                </button>
              </div>
            </form>
          </section>

          <section className="profile-card">
            <h2>{TEXT.passwordSection}</h2>
            <form className="profile-form" onSubmit={handlePasswordSubmit}>
              <label className="profile-field">
                <span>{TEXT.oldPassword}</span>
                <input
                  type="password"
                  value={passwordForm.oldPassword}
                  onChange={handlePasswordFieldChange('oldPassword')}
                  required
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.newPassword}</span>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFieldChange('newPassword')}
                  required
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.confirmPassword}</span>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordFieldChange('confirmPassword')}
                  required
                />
              </label>
              <label className="profile-field">
                <span>{TEXT.code}</span>
                <div className="profile-code-row">
                  <input
                    type="text"
                    value={passwordForm.code}
                    onChange={handlePasswordFieldChange('code')}
                    placeholder={TEXT.code}
                  />
                  <button
                    type="button"
                    className="profile-code-button"
                    onClick={handleSendCode}
                    disabled={codeSending || codeCountdown > 0 || !profile.phone}
                  >
                    {codeCountdown > 0 ? `${codeCountdown}${TEXT.resendAfter}` : TEXT.sendCode}
                  </button>
                </div>
              </label>
              <div className="profile-actions">
                <button type="submit" className="profile-primary" disabled={changingPassword}>
                  {TEXT.save}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default ProfilePage
