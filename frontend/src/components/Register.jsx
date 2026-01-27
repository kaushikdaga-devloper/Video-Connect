import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/AuthStyles.css";
const API_URL =import.meta.env.VITE_API_URL;

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // 1️⃣ Password match check
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    // 2️⃣ Password strength
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          
        },
        credentials: "include",
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Registration failed");
      }

      
      navigate("/login");
      alert("Account created successfully 🎉");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid auth-wrapper">
      <div className="container">
        <div className="row g-0 auth-card">

          {/* Left Side */}
          <div className="col-lg-6 d-none d-lg-flex auth-hero-side bg-dark">
            <div style={{ background: "rgba(255,255,255,0.1)", padding: 20, borderRadius: 10 }}>
              <h2 className="fw-bold mb-3">Join the future of work.</h2>
              <ul className="list-unstyled">
                <li className="mb-2">✓ HD Video Conferencing</li>
                <li className="mb-2">✓ Real-time Screen Sharing</li>
                <li className="mb-2">✓ Enterprise Security</li>
              </ul>
            </div>
          </div>

          {/* Right Side */}
          <div className="col-lg-6 form-side">
            <div className="mb-4">
              <h3 className="brand-logo text-primary mb-2">VideoConnect</h3>
              <h2 className="fw-bold">Create an account</h2>
              <p className="text-muted">Start your 14-day free trial today.</p>
            </div>

            {error && (
              <div className="alert alert-warning">
                <small>{error}</small>
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* Username */}
              <div className="form-floating mb-3">
                <input
                  type="text"
                  className="form-control"
                  id="regUsername"
                  name="username"
                  placeholder="Username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="regUsername">Username</label>
              </div>

              {/* Email */}
              <div className="form-floating mb-3">
                <input
                  type="email"
                  className="form-control"
                  id="regEmail"
                  name="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="regEmail">Work Email</label>
              </div>

              {/* Password */}
              <div className="form-floating mb-3 position-relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  id="regPass"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="regPass">Password (8+ chars)</label>

                <span
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: 15,
                    top: "50%",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                  }}
                >
                  {showPassword ? "🙈" : "👁️"}
                </span>
              </div>

              {/* Confirm Password */}
              <div className="form-floating mb-4">
                <input
                  type={showPassword ? "text" : "password"}
                  className={`form-control ${error.includes("match") ? "is-invalid" : ""}`}
                  id="regConfirm"
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <label htmlFor="regConfirm">Confirm Password</label>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-3 fw-bold shadow-sm"
                disabled={loading}
              >
                {loading ? "Creating Account..." : "Get Started"}
              </button>

              <div className="text-center mt-4 text-muted">
                Already have an account?{" "}
                <Link to="/login" className="fw-bold text-primary text-decoration-none">
                  Sign in
                </Link>
              </div>

              <div className="mt-4 text-center">
                <small className="text-muted" style={{ fontSize: "0.75rem" }}>
                  By signing up, you agree to our <a href="#">Terms</a> and{" "}
                  <a href="#">Privacy Policy</a>.
                </small>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Register;
