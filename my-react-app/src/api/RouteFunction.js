// withRouter.js
import React from 'react'
import { useNavigate, useLocation, useParams } from 'react-router-dom'

export function withRouter(WrappedComponent) {
  return function WithRouter(props) {
    const navigate = useNavigate()
    const location = useLocation()
    const params = useParams()
    return React.createElement(WrappedComponent, { ...props, router: { navigate, location, params } })
  }
}
