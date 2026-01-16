import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/AuthStyles.css';

const HomePage = () => {
  return (
    <div className="landing-wrapper">
      {/* --- HERO SECTION --- */}
      <section className="hero-section">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill mb-3 fw-bold">
                New: AI Noise Cancellation is here!
              </span>
              <h1 className="display-3 fw-bold mb-4 text-dark">
                Video meetings <br />
                <span className="text-primary">reimagined</span> for teams.
              </h1>
              <p className="lead text-muted mb-5">
                Connect, collaborate, and celebrate from anywhere with VideoConnect. 
                Crystal clear HD audio and video designed for the modern workspace.
              </p>
              <div className="d-flex flex-column flex-sm-row gap-3">
                <Link to="/register" className="btn btn-primary btn-lg px-4 py-3 fw-bold rounded-pill shadow">
                  Start for Free
                </Link>
                <Link to="/join" className="btn btn-outline-dark btn-lg px-4 py-3 fw-bold rounded-pill">
                  Join a Meeting
                </Link>
              </div>
              <div className="mt-4 text-muted small">
                <i className="bi bi-check-circle-fill text-success me-2"></i>
                No credit card required.
              </div>
            </div>
            <div className="col-lg-6 d-none d-lg-block">
              {/* Illustration Placeholder */}
              <div className="position-relative">
                
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section className="py-5">
        <div className="container py-5">
          <div className="text-center mb-5">
            <h2 className="fw-bold">Everything you need to work better</h2>
            <p className="text-muted">Simple to use, difficult to live without.</p>
          </div>
          
          <div className="row g-4">
            {/* Feature 1 */}
            <div className="col-md-4">
              <div className="card h-100 p-4 landing-card">
                <div className="feature-icon">
                  <i className="bi bi-camera-video"></i>
                </div>
                <h5 className="fw-bold">HD Video & Audio</h5>
                <p className="text-muted">Experience high-definition video calls with minimal latency, even on slower connections.</p>
              </div>
            </div>
            {/* Feature 2 */}
            <div className="col-md-4">
              <div className="card h-100 p-4 landing-card">
                <div className="feature-icon text-success" style={{backgroundColor: '#e8f5e9'}}>
                  <i className="bi bi-shield-lock"></i>
                </div>
                <h5 className="fw-bold">Enterprise Security</h5>
                <p className="text-muted">Your data is safe with us. We use AES-256 bit encryption and secure meeting locks.</p>
              </div>
            </div>
            {/* Feature 3 */}
            <div className="col-md-4">
              <div className="card h-100 p-4 landing-card">
                <div className="feature-icon text-warning" style={{backgroundColor: '#fff3e0'}}>
                  <i className="bi bi-layout-text-window-reverse"></i>
                </div>
                <h5 className="fw-bold">Screen Sharing</h5>
                <p className="text-muted">Share your entire screen or just a single application with one click.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- STATS SECTION --- */}
      <section className="container mb-5">
        <div className="stats-section shadow-lg">
          <div className="row text-center">
            <div className="col-md-4">
              <h2 className="fw-bold">10M+</h2>
              <p className="mb-0 opacity-75">Daily Meetings</p>
            </div>
            <div className="col-md-4">
              <h2 className="fw-bold">99.9%</h2>
              <p className="mb-0 opacity-75">Uptime SLA</p>
            </div>
            <div className="col-md-4">
              <h2 className="fw-bold">190+</h2>
              <p className="mb-0 opacity-75">Countries Reached</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- CALL TO ACTION --- */}
      <section className="py-5 text-center">
        <div className="container py-5">
          <h2 className="fw-bold mb-4">Ready to elevate your communication?</h2>
          <Link to="/register" className="btn btn-primary btn-lg px-5 py-3 fw-bold rounded-pill">
            Get Started Today
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;