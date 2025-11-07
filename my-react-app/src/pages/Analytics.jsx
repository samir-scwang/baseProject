import React, { Component } from 'react'
import axios from 'axios'

class Analytics extends Component {
  state = {
    loading: false,
    result: null,
    error: null,
    lastScenario: ''
  }

  makeRequest = async (scenario, config = {}, cleanup) => {
    this.setState({ loading: true, result: null, error: null, lastScenario: scenario })
    const url = '/token/validate'
    const headers = { ...(config.headers || {}) }
    const requestConfig = {
      url,
      method: 'get',
      ...config,
      headers
    }
    try {
      const response = await axios({
        ...requestConfig
      })
      this.setState({ loading: false, result: response.data, error: null })
    } catch (err) {
      const payload = err.response ? err.response.data : { message: err.message }
      this.setState({ loading: false, result: null, error: payload })
    } finally {
      if (typeof cleanup === 'function') {
        cleanup()
      }
    }
  }

  handleValidateCurrent = () => {
    this.makeRequest('使用当前会话 Token 验证')
  }

  handleValidateInvalid = () => {
    this.makeRequest('使用无效 Token 验证', {
      headers: {
        Authorization: 'Bearer invalid.token.value'
      }
    })
  }

  handleValidateWithoutToken = () => {
    const storedToken = sessionStorage.getItem('token')
    if (storedToken) {
      sessionStorage.removeItem('token')
    }
    this.makeRequest(
      '不携带 Token 验证',
      {},
      () => {
        if (storedToken) {
          sessionStorage.setItem('token', storedToken)
        }
      }
    )
  }

  formatPayload = (payload) => {
    if (payload == null) return ''
    if (typeof payload === 'string') return payload
    try {
      return JSON.stringify(payload, null, 2)
    } catch {
      return String(payload)
    }
  }

  render() {
    const { loading, result, error, lastScenario } = this.state
    const currentToken = sessionStorage.getItem('token') || '(当前无 token)'
    const username = sessionStorage.getItem('username') || '(未保存)'

    return (
      <div className="analytics-page">
        <h1>统计分析 · Token 调试</h1>
        <p>使用下方按钮调用后端 <code>/token/validate</code> 接口，检查 Header 中的 token 和用户名是否正确传递。</p>

        <section className="session-info">
          <h2>当前会话信息</h2>
          <p><strong>Token：</strong><code>{currentToken}</code></p>
          <p><strong>用户名：</strong>{username}</p>
        </section>

        <section className="test-controls">
          <h2>快速测试</h2>
          <div className="button-row">
            <button onClick={this.handleValidateCurrent} disabled={loading}>
              使用当前 Token 验证
            </button>
            <button onClick={this.handleValidateInvalid} disabled={loading}>
              使用无效 Token
            </button>
            <button onClick={this.handleValidateWithoutToken} disabled={loading}>
              不携带 Token
            </button>
          </div>
        </section>

        <section className="test-output">
          <h2>响应结果</h2>
          {lastScenario && <p><strong>场景：</strong>{lastScenario}</p>}
          {loading && <p>请求中...</p>}
          {!loading && result && (
            <pre>{this.formatPayload(result)}</pre>
          )}
          {!loading && error && (
            <pre className="error-output">{this.formatPayload(error)}</pre>
          )}
        </section>
      </div>
    )
  }
}

export default Analytics
