import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

/* ================= LAYOUTS ================= */
import Navbar from "./layout/NavBar";
import Footer from "./layout/Footer";

/* ================= AUTH ================= */
import Login from "./components/Login";
import Register from "./components/Register";

/* ================= CORE PAGES ================= */
import HomePage from "./pages/HomePage";
import Dashboard from "./pages/Dashboard";

/* ================= MEETING FLOW ================= */
import CreateMeetingPage from "./pages/CreateMeetingPage";
import MeetingStatusPage from "./pages/MeetingStatusPage";
import JoinMeetingPage from "./pages/JoinMeetingPage";
import MeetingEntryPage from "./pages/MeetingEntryPage";
import MeetingRoom from "./pages/MeetingRoom";

import "./styles/AuthStyles.css";
import "./styles/meetingroom.ui.scss";
import "./styles/meeting-experience.scss";


/* ================= PROTECTED ROUTE ================= */
const ProtectedRoute = ({ isLoggedIn, isLoading, children }) => {
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100 bg-dark">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

/* ================= MAIN LAYOUT ================= */
const MainLayout = ({ isLoggedIn, setIsLoggedIn }) => (
  <div className="d-flex flex-column min-vh-100">
    <Navbar isLoggedIn={isLoggedIn} setIsLoggedIn={setIsLoggedIn} />
    <main className="flex-grow-1" style={{ marginTop: "70px" }}>
      <Outlet />
    </main>
    <Footer />
  </div>
);

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

  /* ================= 1. SESSION CHECK (FORCE FIX) ================= */
  useEffect(() => {
    const verifySession = async () => {
      try {
        // 🔥 MOBILE FIX: Check localStorage first
        const localToken = localStorage.getItem("authToken");
        
        // Prepare headers (Add Authorization if token exists)
        const headers = { "Content-Type": "application/json" };
        if (localToken) {
           headers["Authorization"] = `Bearer ${localToken}`;
        }

        const res = await fetch(`${API_URL}/me`, {
          credentials: "include", 
          headers: headers // Send the header!
        });

        setIsLoggedIn(res.ok);
      } catch {
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, [API_URL]);

  /* ================= 2. SERVER WAKE-UP PING ================= */
  useEffect(() => {
    const wakeUpBackend = async () => {
      try {
        await fetch(`${API_URL}/health`, { mode: 'no-cors' });
        console.log("⏰ Sent wake-up ping to backend");
      } catch (err) {}
    };

    wakeUpBackend();
    const intervalId = setInterval(wakeUpBackend, 5 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [API_URL]);

  return (
    <Router>
      <Routes>
        <Route element={<MainLayout isLoggedIn={isLoggedIn} setIsLoggedIn={setIsLoggedIn} />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/meeting/join" element={<JoinMeetingPage isLoggedIn={isLoggedIn} />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} isLoading={isLoading}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meeting/create"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} isLoading={isLoading}>
                <CreateMeetingPage isLoggedIn={isLoggedIn} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meeting/:meeting_id/ready"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} isLoading={isLoading}>
                <MeetingStatusPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Meeting Routes */}
        <Route path="/meeting/:meeting_id/entry" element={<MeetingEntryPage />} />
        <Route path="/meeting/:meeting_id" element={<MeetingRoom />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;