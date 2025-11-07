import React, { Component, createRef } from 'react'
import { FiSearch, FiBell, FiMenu, FiCheckCircle } from 'react-icons/fi'
import { Routes, Route } from 'react-router-dom'
import { withRouter } from './api/RouteFunction.js'
import './App.css'
import { sidebarItems, routeConfigs } from './routes/appRoutes.jsx'

// function CoursesPage() {
//   return <h2>课程管理页面</h2>
// }

class App extends Component {
  constructor(props) {
    super(props)
    this.state = {
      isCollapsed: false,
      activeKey: 'home',
      userMenuOpen: false,
      searchValue: '',
      showToast: false,
      toastMessage: '',
    }
    this.userMenuRef = createRef()
    this.handleClickOutside = this.handleClickOutside.bind(this)
    this.handleLogout = this.handleLogout.bind(this)
    this.closeToast = this.closeToast.bind(this)
  }

  componentDidMount() {
    document.addEventListener('mousedown', this.handleClickOutside)
    const welcomePending = sessionStorage.getItem('welcomePending')
    if (welcomePending === '1') {
      const username = sessionStorage.getItem('username') || ''
      const msg = username ? `欢迎你，${username}` : '欢迎回来'
      this.setState({ showToast: true, toastMessage: msg })
      sessionStorage.removeItem('welcomePending')
    }
  }

  componentWillUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside)
    if (this.toastTimer) {
      clearTimeout(this.toastTimer)
    }
  }

  componentDidUpdate(prevProps, prevState) {
    if (this.state.showToast && !prevState.showToast) {
      if (this.toastTimer) clearTimeout(this.toastTimer)
      this.toastTimer = setTimeout(() => this.setState({ showToast: false }), 3000)
    }
  }

  closeToast() {
    if (this.toastTimer) clearTimeout(this.toastTimer)
    this.setState({ showToast: false })
  }

  handleOpenProfile = () => {
    this.setState({ userMenuOpen: false, activeKey: 'profile' }, () => {
      this.props.router.navigate('/profile')
    })
  }

  handleClickOutside(e) {
    if (this.userMenuRef.current && !this.userMenuRef.current.contains(e.target)) {
      this.setState({ userMenuOpen: false })
    }
  }

  handleLogout() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('username')
    sessionStorage.removeItem('welcomePending')
    this.setState({ userMenuOpen: false })
    this.props.router.navigate('/login')
  }

  get menuItems() {
    return sidebarItems
  }

  handleMenuClick(item) {
    this.setState({ activeKey: item.key })
    this.props.router.navigate(item.path)   // 页面跳转
  }

  render() {
    const { isCollapsed, activeKey, userMenuOpen, searchValue } = this.state

    return (
      <div className={`app-layout ${isCollapsed ? 'collapsed' : ''}`}>
        {this.state.showToast && (
          <div className="toast toast-success toast-enter-active">
            <span className="toast-icon"><FiCheckCircle /></span>
            <div>
              <p className="toast-title">登录成功</p>
              <p className="toast-text">{this.state.toastMessage}</p>
            </div>
            <button className="toast-close" aria-label="关闭" onClick={this.closeToast}>×</button>
          </div>
        )}
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="logo">
              <span className="logo-mark">MS</span>
              {!isCollapsed && <span className="logo-text">管理系统</span>}
            </div>
            <button
              className="collapse-btn"
              onClick={() => this.setState({ isCollapsed: !isCollapsed })}
              aria-label="折叠/展开侧边栏"
            >
              {isCollapsed ? '▶' : '◀'}
            </button>
          </div>
          <nav className="nav-menu">
            {this.menuItems.map(item => (
              <button
                key={item.key}
                className={`nav-item ${activeKey === item.key ? 'active' : ''}`}
                onClick={() => this.handleMenuClick(item)}
              >
                <span className="nav-icon">{item.icon}</span>
                {!isCollapsed && <span className="nav-label">{item.label}</span>}
              </button>
            ))}
          </nav>
        </aside>

        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button menu-toggle"
              onClick={() => this.setState({ isCollapsed: !isCollapsed })}
              aria-label="折叠/展开侧边栏"
            >
              <FiMenu />
            </button>
            {/* <h1 className="page-title">{this.pageTitle}</h1> */}
          </div>
          <div className="topbar-right">
            <div className="search-box">
              <FiSearch className="search-icon" />
              <input
                value={searchValue}
                onChange={(e) => this.setState({ searchValue: e.target.value })}
                placeholder="搜索..."
                aria-label="搜索"
              />
            </div>
            <button className="icon-button" aria-label="通知">
              <FiBell />
              <span className="badge">3</span>
            </button>
            <div className="user-area" ref={this.userMenuRef}>
              <button
                className="avatar"
                onClick={() => this.setState({ userMenuOpen: !userMenuOpen })}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
              >
                <span>JD</span>
              </button>
              {userMenuOpen && (
                <div className="user-menu" role="menu">
                  <button role="menuitem" onClick={this.handleOpenProfile}>{'\u4e2a\u4eba\u4e2d\u5fc3'}</button>
                  <button role="menuitem" onClick={this.handleLogout}>{'\u9000\u51fa\u767b\u5f55'}</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="main-content">
          <Routes>
            {routeConfigs.map(({ path, element }) => (
              <Route key={path} path={path} element={element} />
            ))}
            </Routes>
        </main>
      </div>
    )
  }
}

export default withRouter(App)
