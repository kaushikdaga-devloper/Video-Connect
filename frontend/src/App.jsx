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
import "./styles/meetingroom.scss";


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

/* ================= MAIN LAYOUT (Navbar + Footer) ================= */
const MainLayout = ({ isLoggedIn, setIsLoggedIn }) => (
  <div className="d-flex flex-column min-vh-100">
    {/* ✅ PASS it to Navbar */}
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
  const API_URL = import.meta.env.VITE_API_URL;

  /* ================= SESSION CHECK ================= */
  useEffect(() => {
    const verifySession = async () => {
      try {
        const res = await fetch(`${API_URL}/me`, {
          credentials: "include",
        });
        setIsLoggedIn(res.ok);
      } catch {
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  /* ================= 2. SERVER WAKE-UP PING (HEARTBEAT) ================= */
useEffect(() => {
  const wakeUpBackend = async () => {
    try {
      // 'no-cors' is faster/lighter just for waking up
      await fetch(`${API_URL}/health`, { mode: 'no-cors' });
      console.log("⏰ Sent wake-up ping to backend");
    } catch (err) {
      // Errors are expected if network is down, silent fail is fine
    }
  };

  // 1. Ping immediately on load
  wakeUpBackend();

  // 2. Ping again every 5 minutes (300,000 milliseconds)
  // This prevents Render from sleeping while the user is looking at the site
  const intervalId = setInterval(wakeUpBackend, 5 * 60 * 1000);

  // 3. Cleanup: Stop pinging when the user closes the tab/app
  return () => clearInterval(intervalId);
}, [API_URL]);

  return (
    <Router>
      <Routes>

        {/* ================= ROUTES WITH NAVBAR ================= */}
       {/* ✅ PASS setIsLoggedIn here */}
<Route element={<MainLayout isLoggedIn={isLoggedIn} setIsLoggedIn={setIsLoggedIn} />}>
          <Route path="/" element={<HomePage />} />

          <Route
            path="/login"
            element={<Login setIsLoggedIn={setIsLoggedIn} />}
          />
          <Route path="/register" element={<Register />} />

          {/* Guest join form (public) */}
          <Route
            path="/meeting/join"
            element={<JoinMeetingPage isLoggedIn={isLoggedIn} />}
          />

          {/* Host protected pages */}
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

        {/* ================= FULLSCREEN MEETING FLOW (NO NAVBAR) ================= */}

        {/* 🚪 Gatekeeper (guests only) */}
        <Route
          path="/meeting/:meeting_id/entry"
          element={<MeetingEntryPage />}
        />

        {/* ⏳ Waiting room */}
        

        {/* 🎥 ACTUAL MEETING ROOM
            - Host lands here directly after Start
            - Guest lands here ONLY after entry validation */}
        <Route
          path="/meeting/:meeting_id"
          element={<MeetingRoom />}
        />

        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </Router>
  );
}

export default App;
