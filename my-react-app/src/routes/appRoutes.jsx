import React from 'react'
import { AiOutlineHome } from 'react-icons/ai'
import { FiUsers, FiSettings, FiBarChart2 } from 'react-icons/fi'
import { RiBook2Line } from 'react-icons/ri'
import { TbCertificate } from 'react-icons/tb'

import HomePage from '../pages/HomePage.jsx'
import GradeManagement from '../pages/GradeManage.jsx'
import CoursesPage from '../pages/CourseManage.jsx'
import ChatPage from '../pages/ChatPage.jsx'
import Analytics from '../pages/Analytics.jsx'
import ProfilePage from '../pages/ProfilePage.jsx'

export const sidebarItems = [
  { key: 'home', label: '\u9996\u9875', icon: <AiOutlineHome />, path: '/' },
  { key: 'users', label: '\u7528\u6237\u7BA1\u7406', icon: <FiUsers />, path: '/users' },
  { key: 'courses', label: '\u8BFE\u7A0B\u7BA1\u7406', icon: <RiBook2Line />, path: '/courses' },
  { key: 'AIChatPage', label: 'AI \u5BF9\u8BDD', icon: <TbCertificate />, path: '/AIChatPage' },
  { key: 'analytics', label: '\u7EDF\u8BA1\u5206\u6790', icon: <FiBarChart2 />, path: '/analytics' },
  { key: 'settings', label: '\u8BBE\u7F6E', icon: <FiSettings />, path: '/settings' },
  { key: 'coco', label: '\u8BBE\u7F6E', icon: <FiSettings />, path: '/coco' }
]

export const routeConfigs = [
  { path: '/', element: <HomePage /> },
  { path: '/users', element: <GradeManagement /> },
  { path: '/courses', element: <CoursesPage /> },
  { path: '/AIChatPage', element: <ChatPage /> },
  { path: '/analytics', element: <Analytics /> },
  { path: '/profile', element: <ProfilePage /> },
  { path: '/settings', element: <div>\u8BBE\u7F6E\u9875\u9762</div>},
  { path: '/coco', element: <div>\u8BBE\u7F6E\u9875\u9762</div>}
]
