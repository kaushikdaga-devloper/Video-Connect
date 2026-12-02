import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = ({ isLoggedIn, setIsLoggedIn }) => {
  const navigate = useNavigate();

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
  
  const handleLogout = async () => {
    try {
      // 1. Clear frontend state
      setIsLoggedIn(false);
      // REMOVED: if (setUser) setUser(null); <--- This was crashing your code

      // 2. Clear storage
      localStorage.removeItem('user');
      sessionStorage.removeItem('meetingData');

      // 3. Call backend
      const response = await fetch(`${API_URL}/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.warn('Logout warning:', await response.json());
      }
      
      // 4. Clear frontend cookies (safety net)
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // 5. Navigate home
      navigate('/', { replace: true });
      // REMOVED: window.location.reload(); 
      // You don't need reload if setIsLoggedIn(false) works correctly!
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
              <a className="nav-link" href="/#features">Features</a>
            </li>
            <li className="nav-item">
              <Link className="nav-link text-primary fw-bold" to="/meeting/join">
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
                  Create account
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
