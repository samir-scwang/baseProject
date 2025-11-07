import React, { Component } from 'react'
import './HomePage.css'

export default class HomePage extends Component {
  render() {
    const username = sessionStorage.getItem('username') || '同学'
    return (
      <div className="home-container">
        <section className="welcome-banner">
          <h2>你好，{username} 👋</h2>
        </section>
      </div>
    )
  }
}
