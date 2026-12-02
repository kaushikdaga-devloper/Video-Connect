import React from "react";
import { Link } from "react-router-dom";
import { FaVideo } from "react-icons/fa";

const Footer = () => (
  <footer className="site-footer">
    <div className="container">
      <div className="row gy-4 align-items-start">
        <div className="col-lg-6">
          <Link to="/" className="site-footer-brand">
            <span className="site-footer-mark"><FaVideo aria-hidden="true" /></span>
            Video Connect
          </Link>
          <p className="site-footer-description">
            Video meetings, screen sharing, and room controls in one place.
          </p>
        </div>

        <nav className="col-6 col-lg-3" aria-label="Product links">
          <h2 className="site-footer-heading">Explore</h2>
          <ul className="site-footer-links">
            <li><a href="/#features">Features</a></li>
            <li><Link to="/meeting/create">Create a meeting</Link></li>
            <li><Link to="/meeting/join">Join a meeting</Link></li>
          </ul>
        </nav>

        <nav className="col-6 col-lg-3" aria-label="Account links">
          <h2 className="site-footer-heading">Account</h2>
          <ul className="site-footer-links">
            <li><Link to="/login">Sign in</Link></li>
            <li><Link to="/register">Create account</Link></li>
            <li><Link to="/dashboard">Dashboard</Link></li>
          </ul>
        </nav>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} Video Connect</span>
        <span>Meet. Share. Connect.</span>
      </div>
    </div>
  </footer>
);

export default Footer;
