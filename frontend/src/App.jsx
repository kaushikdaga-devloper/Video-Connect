import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet // 👈 Import Outlet
} from "react-router-dom";

// ... existing imports ...
import Navbar from "./layout/NavBar";
import Footer from "./layout/Footer";
import Login from "./components/Login";
import Register from "./components/Register";
import HomePage from "./pages/HomePage";
import Dashboard from "./pages/Dashboard";
import CreateMeetingPage from "./pages/CreateMeetingPage";
import JoinMeetingPage from "./pages/JoinMeetingPage";
import MeetingStatusPage from "./pages/MeetingStatusPage";
import MeetingRoom from "./pages/MeetingRoom";

import "./styles/AuthStyles.css";

/* ================= PROTECTED ROUTE ================= */
const ProtectedRoute = ({ isLoggedIn, isLoading, children }) => {
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border" role="status" />
      </div>
    );
  }
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

/* ================= LAYOUT WRAPPER ================= */
// This handles Navbar and Footer for standard pages only
const MainLayout = ({ isLoggedIn }) => {
  return (
    <>
      <Navbar isLoggedIn={isLoggedIn} />
      <main className="flex-grow-1" style={{ marginTop: "70px", minHeight: "80vh" }}>
        <Outlet /> 
      </main>
      <Footer />
    </>
  );
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      try {
        const res = await fetch("http://localhost:8000/me", { credentials: "include" });
        setIsLoggedIn(res.ok);
      } catch {
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false);
      }
    };
    verifySession();
  }, []);

  return (
    <Router>
      <Routes>
        
        {/* 1️⃣ STANDARD PAGES (With Navbar & Footer) */}
        <Route element={<MainLayout isLoggedIn={isLoggedIn} />}>
          
          {/* PUBLIC */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/meeting/join" element={<JoinMeetingPage />} />

          {/* PROTECTED */}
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
                <CreateMeetingPage />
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

        {/* 2️⃣ FULL SCREEN PAGES (NO Navbar/Footer) */}
        <Route path="/meeting/:meeting_id" element={<MeetingRoom />} />

        {/* CATCH ALL */}
        <Route path="*" element={<Navigate to="/" replace />} />
        
      </Routes>
    </Router>
  );
}

export default App;