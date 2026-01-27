import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import "../styles/AuthStyles.css";

const JoinMeetingPage = ({ isLoggedIn }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [meetingData, setMeetingData] = useState({
    meetingInput: searchParams.get("meetingId") || "",
    passcode: searchParams.get("passcode") || "",
    displayName: "",
  });

  const [error, setError] = useState("");

  /* ✅ ALWAYS READ ERROR FROM ROUTER STATE */
  useEffect(() => {
    if (location.state?.error) {
      setError(location.state.error);
    }
  }, [location.state]);

  /* Autofill name for logged-in users */
  useEffect(() => {
    if (isLoggedIn) {
      setMeetingData((prev) => ({
        ...prev,
        displayName: prev.displayName || "Authenticated User",
      }));
    }
  }, [isLoggedIn]);

  const handleChange = (e) => {
    setMeetingData({ ...meetingData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleJoin = (e) => {
    e.preventDefault();

    let meeting_id = meetingData.meetingInput.trim();
    if (meeting_id.includes("/meeting/")) {
      meeting_id = meeting_id.split("/meeting/")[1].split("?")[0];
    }

    if (!meeting_id) {
      setError("Meeting ID is required.");
      return;
    }

    if (!meetingData.displayName.trim()) {
      setError("Your name is required.");
      return;
    }

    navigate(`/meeting/${meeting_id}/entry`, {
      state: {
        passcode: meetingData.passcode,
        guestName: meetingData.displayName.trim(),
        verifying: true,
      },
    });
  };

  return (
    <div className="container-fluid auth-wrapper bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-lg border-0 rounded-4">
              <div className="card-body p-5">
                <h2 className="fw-bold text-center mb-4">Join Meeting</h2>

                {error && (
                  <div className="alert alert-danger text-center small mb-3">
                    {error}
                  </div>
                )}

                <form onSubmit={handleJoin}>
                  <div className="form-floating mb-3">
                    <input
                      type="text"
                      className="form-control"
                      name="meetingInput"
                      value={meetingData.meetingInput}
                      onChange={handleChange}
                      placeholder="Meeting ID"
                    />
                    <label>Meeting ID</label>
                  </div>

                  <div className="form-floating mb-3">
                    <input
                      type="password"
                      className="form-control"
                      name="passcode"
                      value={meetingData.passcode}
                      onChange={handleChange}
                      placeholder="Passcode"
                    />
                    <label>Passcode (if required)</label>
                  </div>

                  <div className="form-floating mb-4">
                    <input
                      type="text"
                      className="form-control"
                      name="displayName"
                      value={meetingData.displayName}
                      onChange={handleChange}
                      placeholder="Your Name"
                    />
                    <label>Your Name</label>
                  </div>

                  <button className="btn btn-primary w-100 py-3 fw-bold">
                    Join Meeting
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinMeetingPage;
