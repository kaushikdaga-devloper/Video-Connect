import React from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaCommentAlt,
  FaDesktop,
  FaEllipsisH,
  FaLaptop,
  FaMicrophone,
  FaUsers,
  FaVideo,
} from "react-icons/fa";
import "../styles/AuthStyles.css";

const HomePage = () => (
  <div className="landing-page">
    <section className="landing-hero">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <span className="landing-eyebrow">
              <span className="landing-eyebrow-dot" />
              Straightforward video meetings
            </span>
            <h1 className="landing-title">
              Meet face to face.
              <span>Share what matters.</span>
            </h1>
            <p className="landing-description">
              Start or join a video meeting, talk with your team, share your screen, and manage the room in one place.
            </p>
            <div className="landing-actions">
              <Link to="/meeting/create" className="landing-primary-action">
                Create a meeting <FaArrowRight aria-hidden="true" />
              </Link>
              <Link to="/meeting/join" className="landing-secondary-action">
                Join a meeting
              </Link>
            </div>
            <p className="landing-note">
              <FaLaptop aria-hidden="true" />
              Meet in your browser. No app download needed.
            </p>
          </div>

          <div className="col-lg-6">
            <div className="landing-visual" aria-hidden="true">
              <div className="landing-orbit landing-orbit-one" />
              <div className="landing-orbit landing-orbit-two" />
              <div className="landing-visual-card">
                <div className="landing-visual-heading">
                  <span className="landing-visual-mark">
                    <FaVideo />
                  </span>
                  <span>
                    <strong>Video Connect</strong>
                    <small>Everything in one room</small>
                  </span>
                  <FaEllipsisH />
                </div>
                <div className="landing-visual-center">
                  <div className="landing-visual-icon">
                    <FaVideo />
                  </div>
                  <span>Make space for a good conversation.</span>
                </div>
                <div className="landing-visual-features">
                  <span><FaMicrophone /> Video &amp; audio</span>
                  <span><FaDesktop /> Screen sharing</span>
                  <span><FaUsers /> Room controls</span>
                </div>
              </div>
              <span className="landing-float-chip landing-chip-share">
                <FaDesktop /> Share your screen
              </span>
              <span className="landing-float-chip landing-chip-chat">
                <FaCommentAlt /> Stay in the conversation
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="landing-features" id="features">
      <div className="container">
        <div className="landing-section-heading">
          <span className="landing-section-kicker">The essentials, together</span>
          <h2>Everything for a focused meeting.</h2>
          <p>Simple tools to bring people together and keep the conversation moving.</p>
        </div>

        <div className="row g-4">
          <div className="col-md-4">
            <article className="landing-feature-card">
              <span className="landing-feature-icon"><i className="bi bi-camera-video" /></span>
              <h3>Create or join</h3>
              <p>Host a meeting or join one with the meeting details you were given.</p>
            </article>
          </div>
          <div className="col-md-4">
            <article className="landing-feature-card">
              <span className="landing-feature-icon feature-icon-blue"><i className="bi bi-display" /></span>
              <h3>Share your screen</h3>
              <p>Bring a presentation or anything on your screen into the conversation.</p>
            </article>
          </div>
          <div className="col-md-4">
            <article className="landing-feature-card">
              <span className="landing-feature-icon feature-icon-violet"><i className="bi bi-people" /></span>
              <h3>Manage the room</h3>
              <p>See who's here, use meeting chat, and manage participant access.</p>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section className="landing-cta">
      <div className="container">
        <div className="landing-cta-panel">
          <div>
            <span className="landing-section-kicker">Ready when you are</span>
            <h2>Make your next meeting a little simpler.</h2>
            <p>Create a room or join a meeting you've been invited to.</p>
          </div>
          <div className="landing-actions">
            <Link to="/meeting/create" className="landing-primary-action">
            Create a meeting <FaArrowRight aria-hidden="true" />
            </Link>
            <Link to="/meeting/join" className="landing-secondary-action">
              Join a meeting
            </Link>
          </div>
        </div>
      </div>
    </section>
  </div>
);

export default HomePage;
