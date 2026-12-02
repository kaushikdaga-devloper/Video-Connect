import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/AuthStyles.css';
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const Login = ({ setIsLoggedIn }) => {   
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for cookies
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        // 🔥 MOBILE FIX: Save token to localStorage as backup
        // Mobile browsers (Safari/Chrome) often block cross-site cookies.
        if (data.token) {
          localStorage.setItem("authToken", data.token);
        }

        setIsLoggedIn(true);        
        navigate('/dashboard'); 
      } else {
        setError(data.message || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      setError('Connection failed. Please check if your server is running.');
      console.error('Login Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid auth-wrapper">
      <div className="container">
        <div className="row g-0 auth-card shadow-lg">
          
          <div className="col-lg-6 d-none d-lg-flex auth-hero-side">
            <h1 className="display-5 fw-bold mb-4">Connect anywhere, anytime.</h1>
            <p className="lead mb-4">
              Premium video conferencing for professionals.
            </p>
          </div>

          <div className="col-lg-6 form-side">
            <div className="mb-5">
              <h3 className="brand-logo text-primary mb-2">VideoConnect</h3>
              <h2 className="fw-bold">Welcome back</h2>
              <p className="text-muted">Please enter your details to sign in.</p>
            </div>

            {error && (
              <div className="alert alert-danger p-2">
                <small>{error}</small>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-floating mb-3">
                <input
                  type="email"
                  className="form-control"
                  name="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <label>Email address</label>
              </div>

              <div className="form-floating mb-3">
                <input
                  type="password"
                  className="form-control"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <label>Password</label>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-3 fw-bold"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <div className="text-center mt-4 text-muted">
                Don't have an account?{' '}
                <Link to="/register" className="fw-bold text-primary">
                  Sign up free
                </Link>
              </div>
            </form>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;