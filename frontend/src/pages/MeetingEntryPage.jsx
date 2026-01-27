import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

const MeetingEntryPage = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [message, setMessage] = useState("Verifying credentials...");

  useEffect(() => {
    const verify = async () => {
      // Extract data passed from Join Page
      const { passcode, guestName, verifying } = location.state || {};

      /* ===========================================
         1. VALIDATION CHECKS (Gatekeeper)
      =========================================== */
      
      // Security: If user didn't come from the Form, kick them back
      if (!verifying) {
        navigate(`/meeting/join?meetingId=${meeting_id}`);
        return;
      }

      // Input Validation
      if (!guestName || guestName.trim().length < 2) {
        navigate(`/meeting/join?meetingId=${meeting_id}`, {
          state: { error: "Please enter a valid name (minimum 2 characters)." },
        });
        return;
      }

      /* ===========================================
         2. PERSISTENT IDENTITY GENERATION
      =========================================== */
      // We generate the ID here so it matches the one sent to the backend
      const storageKeyPid = `meeting_pid_${meeting_id}`;
      const storageKeyName = `meeting_name_${meeting_id}`;
      
      // Retrieve or Generate ID
      let persistentId = localStorage.getItem(storageKeyPid);
      if (!persistentId) {
        persistentId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem(storageKeyPid, persistentId);
      }
      
      // Store cleaned name
      const cleanName = guestName.trim();
      localStorage.setItem(storageKeyName, cleanName);

      /* ===========================================
         3. ATTEMPT TO JOIN (The Verification)
      =========================================== */
      setMessage("Connecting to meeting...");

      try {
        const res = await fetch(`${API_URL}/meeting/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include", // Important: Check if this user is actually the Host
          body: JSON.stringify({
            meeting_id,
            passcode: passcode || "",
            guestName: cleanName,
            socketId: persistentId, // Send the persistent ID
          }),
        });

        const data = await res.json();
        console.log("Entry Verification Response:", data);

        /* ===========================================
           4. HANDLE RESPONSE (The Handover)
        =========================================== */
        if (res.ok) {
          
          // --- CASE A: WAITING ROOM REQUIRED ---
          if (data.waiting) {
            console.log("⏳ Status: Waiting Room");
            setMessage("Waiting for host approval...");
            
            // Note: We do NOT save a token here because we don't have one yet.
            // We pass the 'waiting' flag to the Room.
            setTimeout(() => {
              navigate(`/meeting/${meeting_id}`, {
                state: {
                  guestName: cleanName,
                  participantId: persistentId,
                  verifying: true,
                  waiting: true // 🔥 Tell MeetingRoom to show Waiting Screen
                }
              });
            }, 800); // Small UX delay
            return;
          }

          // --- CASE B: DIRECT ADMISSION (Host or Open Meeting) ---
          if (data.token) {
            console.log("✅ Status: Admitted");
            setMessage("Entering meeting...");
            
            // 🔥 CRITICAL: Save Session Data for Refresh Protection
            localStorage.setItem(`meeting_token_${meeting_id}`, data.token);
            localStorage.setItem(`meeting_url_${meeting_id}`, data.livekitUrl);
            localStorage.setItem(`meeting_is_host_${meeting_id}`, data.isHost); // Save Host Status!
            
            setTimeout(() => {
              navigate(`/meeting/${meeting_id}`, {
                state: {
                  token: data.token,
                  livekitUrl: data.livekitUrl,
                  isHost: data.isHost,
                  guestName: cleanName,
                  participantId: persistentId,
                  verifying: true
                }
              });
            }, 800);
            return;
          }
        }

        /* ===========================================
           5. HANDLE ERRORS (Invalid Credentials)
        =========================================== */
        let errorMsg = data.message || "Unable to join meeting";
        
        // Map Status Codes to Friendly Messages
        if (res.status === 404) errorMsg = "Meeting not found. Check the ID.";
        else if (res.status === 401) errorMsg = "Incorrect passcode.";
        else if (res.status === 403) errorMsg = "Meeting has not started yet.";
        else if (res.status === 410) errorMsg = "This meeting has ended.";

        console.error("Verification Failed:", errorMsg);
        
        // Clear session data if verification failed
        localStorage.removeItem(`meeting_token_${meeting_id}`);
        
        // Redirect back to Form with Error
        navigate(`/meeting/join?meetingId=${meeting_id}`, {
          state: { error: errorMsg }
        });

      } catch (err) {
        console.error("Network error:", err);
        navigate(`/meeting/join?meetingId=${meeting_id}`, {
          state: { error: "Connection failed. Please check your network." }
        });
      }
    };

    verify();
  }, [meeting_id, navigate, location]);

  return (
    <div className="vh-100 d-flex justify-content-center align-items-center bg-dark text-white">
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
        <h4 className="fw-light">{message}</h4>
        <div className="mt-3">
          <small className="text-muted opacity-75">
            <i className="bi bi-shield-lock-fill me-2"></i>
            Verifying secure connection...
          </small>
        </div>
      </div>
    </div>
  );
};

export default MeetingEntryPage;