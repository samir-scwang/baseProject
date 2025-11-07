import React, { Component } from 'react'
import { withRouter } from './api/RouteFunction.js'
import axios from 'axios'
import CryptoJS from 'crypto-js'   // 前端加密库
import './Login.css'
import { FiUser, FiLock, FiEye, FiEyeOff, FiPhone, FiHash } from 'react-icons/fi'

class Login extends Component {
  state = { username: '', password: '', showPassword: false, remember: false, registerOpen: false, regUsername: '', regPassword: '', regConfirm: '', regPhone: '', regCode: '', regLoading: false, codeSending: false, codeCountdown: 0 }

  REMEMBER_STORE_KEY = 'rememberedCreds'
  REMEMBER_SECRET = 'ms-app-remember-v1'
  codeTimer = null

  componentDidMount() {
    const remembered = this.loadRememberedPassword(this.state.username)
    if (remembered) {
      this.setState({ password: remembered, remember: true })
    }
  }

  componentWillUnmount() {
    this.clearCodeTimer()
  }

  loadRememberedPassword = (username) => {
    try {
      const raw = localStorage.getItem(this.REMEMBER_STORE_KEY)
      if (!raw) return ''
      const map = JSON.parse(raw)
      const cipher = map && map[username]
      if (!cipher) return ''
      const bytes = CryptoJS.AES.decrypt(cipher, this.REMEMBER_SECRET)
      const plain = bytes.toString(CryptoJS.enc.Utf8)
      return plain || ''
    } catch {
      return ''
    }
  }

  saveRememberedPassword = (username, password) => {
    try {
      const raw = localStorage.getItem(this.REMEMBER_STORE_KEY)
      const map = raw ? JSON.parse(raw) : {}
      map[username] = CryptoJS.AES.encrypt(password, this.REMEMBER_SECRET).toString()
      localStorage.setItem(this.REMEMBER_STORE_KEY, JSON.stringify(map))
    } catch {}
  }

  deleteRememberedPassword = (username) => {
    try {
      const raw = localStorage.getItem(this.REMEMBER_STORE_KEY)
      if (!raw) return
      const map = JSON.parse(raw)
      if (map && map.hasOwnProperty(username)) {
        delete map[username]
        localStorage.setItem(this.REMEMBER_STORE_KEY, JSON.stringify(map))
      }
    } catch {}
  }

  openRegisterModal = () => {
    this.clearCodeTimer()
    this.setState({
      registerOpen: true,
      regUsername: this.state.username || '',
      regPassword: '',
      regConfirm: '',
      regPhone: '',
      regCode: '',
      codeCountdown: 0
    })
  }

  closeRegisterModal = () => {
    if (this.state.regLoading) return
    this.clearCodeTimer()
    this.setState({ registerOpen: false })
  }

  handleRegister = async () => {
    const { regUsername, regPassword, regConfirm, regPhone, regCode } = this.state
    if (!regUsername || !regPassword || !regPhone) {
      alert('用户名、密码和手机号不能为空')
      return
    }
    if (regUsername.length < 3) {
      alert('用户名至少 3 个字符')
      return
    }
    if (regPassword.length < 6) {
      alert('密码至少 6 个字符')
      return
    }
    if (regPassword !== regConfirm) {
      alert('两次输入的密码不一致')
      return
    }
    const phonePattern = /^1\d{10}$/
    if (!phonePattern.test(regPhone)) {
      alert('请输入有效的手机号')
      return
    }
    if (!regCode) {
      alert('请输入验证码')
      return
    }
    this.setState({ regLoading: true })
    try {
      const res = await axios.post('/user/register', {
        username: regUsername,
        password: regPassword,
        phone: regPhone,
        code: regCode
      })
      console.log(res.data)
      if (res.data && res.data.code === 200) {
        alert('注册成功，请登录')
        this.clearCodeTimer()
        this.setState({ registerOpen: false, username: regUsername, password: regPassword })
      } else {
        alert('注册失败：' + (res.data && (res.data.message || res.data.msg) || '未知错误'))
        this.startCodeCountdown()
      }
    } catch (e) {
      console.error(e)
      alert('注册请求错误')
      this.startCodeCountdown()
    } finally {
      this.setState({ regLoading: false })
    }
  }

  handleLogin = async () => {
    const { username, password } = this.state

    // 前端先做一次 SHA256 加密（避免明文传输）

      try {
        const res = await axios.post('/user/login', {
        username,
        password: password
      })
        console.log(res.data)
        if (res.data.code == 200) {
          // 保存 token 到 sessionStorage（浏览器关闭后失效）
          const token =
            (res.data && res.data.token) ||
            (res.data && res.data.data && res.data.data.token) ||
            ''
          if (token) {
            sessionStorage.setItem('token', token)
          } else {
            sessionStorage.removeItem('token')
          }
          const userPayload = (res.data && res.data.data) || res.data.user || {}
          const effectiveUsername =
            (userPayload && userPayload.username) ||
            (res.data && res.data.username) ||
            username ||
            ''
          sessionStorage.setItem('username', effectiveUsername)
          sessionStorage.removeItem('phone')
          // 保存 username 与一次性欢迎标记
          sessionStorage.setItem('welcomePending', '1')
          // 记住密码逻辑
          if (this.state.remember) {
            this.saveRememberedPassword(username, password)
          } else {
            this.deleteRememberedPassword(username)
          }
        // 跳转到首页
        this.props.router.navigate('/')
      } else {
        alert('登录失败：' + (res.data && (res.data.message || res.data.msg) || '未知错误'))
      }
    } catch (e) {
      console.error(e)
      alert('请求错误')
    }
  }

  handleSendCode = async () => {
    const { regPhone, codeCountdown, codeSending } = this.state
    if (codeSending || codeCountdown > 0) return
    if (!regPhone) {
      alert('请先填写手机号')
      return
    }
    const phonePattern = /^1\d{10}$/
    if (!phonePattern.test(regPhone)) {
      alert('请输入有效的手机号')
      return
    }
    this.setState({ codeSending: true })
    try {
      const formData = new URLSearchParams()
      formData.append('phone', regPhone)
      const res = await axios.post('/user/code', formData)
      if (res.data && res.data.code === 200) {
        alert('验证码已发送')
        this.startCodeCountdown()
      } else {
        alert('验证码发送失败：' + (res.data && (res.data.message || res.data.msg) || '未知错误'))
        this.startCodeCountdown()
      }
    } catch (e) {
      console.error(e)
      alert('验证码请求错误')
      this.startCodeCountdown()
    } finally {
      this.setState({ codeSending: false })
    }
  }

  startCodeCountdown = () => {
    this.clearCodeTimer()
    this.setState({ codeCountdown: 60 })
    this.codeTimer = setInterval(() => {
      this.setState((prevState) => {
        if (prevState.codeCountdown <= 1) {
          this.clearCodeTimer()
          return { codeCountdown: 0 }
        }
        return { codeCountdown: prevState.codeCountdown - 1 }
      })
    }, 1000)
  }

  clearCodeTimer = () => {
    if (this.codeTimer) {
      clearInterval(this.codeTimer)
      this.codeTimer = null
    }
  }

  render() {
    const { username, password, showPassword, remember } = this.state
    return (
      <div className="auth-page">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">MS</div>
            <h2>学业管理系统登录</h2>
            <p>欢迎回来，请登录账户</p>
          </div>
          <div className="login-form">
            <label className="form-row">
              <FiUser className="input-icon" />
              <input
                type="text"
                placeholder="用户名"
                value={username}
                onChange={(e) => {
                  const nextUser = e.target.value
                  this.setState({ username: nextUser }, () => {
                    const rememberedPwd = this.loadRememberedPassword(nextUser)
                    if (rememberedPwd) {
                      this.setState({ password: rememberedPwd, remember: true })
                    }
                  })
                }}
                aria-label="用户名"
              />
            </label>
            <label className="form-row">
              <FiLock className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="密码"
                value={password}
                onChange={(e) => this.setState({ password: e.target.value })}
                aria-label="密码"
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => this.setState({ showPassword: !showPassword })}
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </label>
            <div className="form-options">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => this.setState({ remember: e.target.checked })}
                />
                记住密码
              </label>
              <button type="button" className="link-button" onClick={this.openRegisterModal}>注册账号</button>
            </div>
            <button className="login-button" onClick={this.handleLogin}>登录</button>
          </div>
          <div className="login-footer">忘记密码？请联系管理员</div>
        </div>
        {this.state.registerOpen && (
          <div className="modal-overlay" role="dialog" aria-modal="true">
            <div className="modal">
              <div className="modal-header">
                <h3>注册新账户</h3>
                <button className="modal-close" onClick={this.closeRegisterModal} aria-label="关闭">×</button>
              </div>
              <div className="modal-body">
                <label className="form-row">
                  <FiUser className="input-icon" />
                  <input
                    type="text"
                    placeholder="用户名"
                    value={this.state.regUsername}
                    onChange={(e) => this.setState({ regUsername: e.target.value })}
                  />
                </label>
                <label className="form-row">
                  <FiPhone className="input-icon" />
                  <input
                    type="tel"
                    placeholder="手机号"
                    value={this.state.regPhone}
                    onChange={(e) => this.setState({ regPhone: e.target.value })}
                  />
                </label>
                <label className="form-row">
                  <FiLock className="input-icon" />
                  <input
                    type="password"
                    placeholder="密码（至少6位）"
                    value={this.state.regPassword}
                    onChange={(e) => this.setState({ regPassword: e.target.value })}
                  />
                </label>
                <label className="form-row">
                  <FiLock className="input-icon" />
                  <input
                    type="password"
                    placeholder="确认密码"
                    value={this.state.regConfirm}
                    onChange={(e) => this.setState({ regConfirm: e.target.value })}
                  />
                </label>
                <label className="form-row verification-row">
                  <FiHash className="input-icon" />
                  <input
                    type="text"
                    placeholder="验证码"
                    value={this.state.regCode}
                    onChange={(e) => this.setState({ regCode: e.target.value })}
                  />
                  <button
                    type="button"
                    className="send-code-button"
                    onClick={this.handleSendCode}
                    disabled={this.state.codeSending || this.state.codeCountdown > 0}
                  >
                    {this.state.codeSending
                      ? '发送中...'
                      : this.state.codeCountdown > 0
                        ? `重新发送(${this.state.codeCountdown}s)`
                        : '发送验证码'}
                  </button>
                </label>
              </div>
              <div className="modal-actions">
                <button className="btn-secondary" type="button" onClick={this.closeRegisterModal} disabled={this.state.regLoading}>取消</button>
                <button className="btn-primary" type="button" onClick={this.handleRegister} disabled={this.state.regLoading}>{this.state.regLoading ? '提交中...' : '注册'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }
}

export default withRouter(Login)
