import './api/axiosConfig.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github.css'; // 你也可以换成 atom-one-dark.css 等主题

import App from './App.jsx'
import Login from './Login.jsx'
import PrivateRoute from './api/PrivateRoute.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* 登录页面 */}
        <Route path="/login" element={<Login />} />
        {/* 系统页面需要登录才能进 */}
        <Route path="/*" element={
          <PrivateRoute>
            <App />
          </PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  </StrictMode>
)
