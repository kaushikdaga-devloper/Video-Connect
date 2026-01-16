import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

const Navbar = ({ isLoggedIn, setIsLoggedIn }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      // OPTIONAL: call backend logout if you have it
      await fetch('http://localhost:8000/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Frontend logout (IMPORTANT)
      setIsLoggedIn(false);
      navigate('/login');
    }
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white fixed-top shadow-sm">
      <div className="container">
        {/* Brand Logo */}
        <Link className="navbar-brand fw-bold text-primary fs-4" to="/">
          VideoConnect
        </Link>

        {/* Mobile Toggle */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          {/* Left Links */}
          <ul className="navbar-nav me-auto fw-medium">
            <li className="nav-item">
              <NavLink className="nav-link" to="/solutions">Solutions</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/pricing">Plans & Pricing</NavLink>
            </li>
            <li className="nav-item">
              <Link className="nav-link text-primary fw-bold" to="/join">
                Join a Meeting
              </Link>
            </li>
          </ul>

          {/* Right Side */}
          <div className="d-flex align-items-center gap-3">
            {isLoggedIn ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-decoration-none text-dark fw-bold"
                >
                  My Dashboard
                </Link>

                <button
                  onClick={handleLogout}
                  className="btn btn-outline-danger fw-bold rounded-pill px-3"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-link text-decoration-none text-dark fw-bold px-0 me-2"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary px-4 fw-bold rounded-pill"
                >
                  Sign Up Free
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
