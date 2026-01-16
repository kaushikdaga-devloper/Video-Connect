import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [activeTab, setActiveTab] = useState("created");
  const [loading, setLoading] = useState(true);

  // Use the environment variable or localhost
  // const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const API_URL = "http://localhost:8000";

  /* ===============================
     FETCH USER
  =============================== */
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API_URL}/me`, {
          method: "GET",
          credentials: "include"
        });

        if (!res.ok) {
          console.error("Failed to fetch user:", res.status);
          return;
        }

        const data = await res.json();
        setUsername(data.user?.username || "");
      } catch (err) {
        console.error("Failed to fetch user", err);
      }
    };

    fetchUser();
  }, []);

  /* ===============================
     FETCH MEETINGS
  =============================== */
  const fetchMeetings = async () => {
    try {
      const res = await fetch(
        `${API_URL}/meeting/history`,
        { credentials: "include" }
      );

      if (!res.ok) {
        console.error("Failed to fetch meetings:", res.status);
        setMeetings([]);
        return;
      }

      const data = await res.json();
      setMeetings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch meetings", error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  /* ===============================
     HELPERS
  =============================== */
  const formatDuration = (seconds) => {
    if (!seconds) return "-";
    const mins = Math.floor(seconds / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return hrs > 0 ? `${hrs}h ${remMins}m` : `${remMins}m`;
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString();

  /* ===============================
     HOST ACTIONS
  =============================== */
  const startMeeting = async (meeting_id) => {
    try {
      const res = await fetch(
        `${API_URL}/meeting/${meeting_id}/start`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      if (!res.ok) {
        // If it's already started, that's fine, just go to the room
        if (res.status !== 400) { 
            alert("Failed to start meeting");
            return;
        }
      }

      await fetchMeetings();
      
      // 🛠️ FIX 1: Navigate to the correct route (remove /room)
      navigate(`/meeting/${meeting_id}`); 

    } catch {
      alert("Failed to start meeting");
    }
  };

  const deleteMeeting = async (meeting_id) => {
    if (!window.confirm("Delete this meeting?")) return;

    try {
      const res = await fetch(
        `${API_URL}/meeting/${meeting_id}`,
        {
          method: "DELETE",
          credentials: "include"
        }
      );

      if (!res.ok) {
        alert("Failed to delete meeting");
        return;
      }

      await fetchMeetings();
    } catch {
      alert("Failed to delete meeting");
    }
  };

  /* ===============================
     FILTERS
  =============================== */
  const createdMeetings = meetings.filter(
    (m) => !["ended", "expired", "deleted"].includes(m.meeting_status)
  );

  const historyMeetings = meetings.filter(
    (m) => ["ended", "expired"].includes(m.meeting_status)
  );

  /* ===============================
     UI
  =============================== */
  return (
    <div className="container-fluid">
      <div className="row">

        {/* Sidebar */}
        <aside className="d-none d-lg-block col-lg-2 border-end min-vh-100 pt-4">
          <div className="nav flex-column nav-pills gap-2 px-3">
            <button
              className={`nav-link text-start ${
                activeTab === "created" ? "active" : "text-dark"
              }`}
              onClick={() => setActiveTab("created")}
            >
              Created Meetings
            </button>

            <button
              className={`nav-link text-start ${
                activeTab === "history" ? "active" : "text-dark"
              }`}
              onClick={() => setActiveTab("history")}
            >
              History
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="col-12 col-lg-10 px-4 py-4">

          <h2 className="fw-bold mb-1">
            👋 Hi, {username || "there"}
          </h2>

          <p className="text-muted mb-4">
            Manage your meetings
          </p>

          {/* Actions */}
          <div className="row g-4 mb-5">
            <div className="col-12 col-md-4">
              <div
                className="card shadow-sm h-100 p-4 border-0"
                role="button"
                onClick={() => navigate("/meeting/create")}
              >
                <h5 className="fw-bold">➕ Create Meeting</h5>
                <p className="text-muted mb-0">
                  Start a new meeting
                </p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div
                className="card shadow-sm h-100 p-4 border-0"
                role="button"
                onClick={() => navigate("/meeting/join")}
              >
                <h5 className="fw-bold">🔗 Join Meeting</h5>
                <p className="text-muted mb-0">
                  Join with ID or link
                </p>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-0 px-4 py-3">
              <h5 className="fw-bold mb-0">
                {activeTab === "created"
                  ? "Created Meetings"
                  : "Meeting History"}
              </h5>
            </div>

            <div className="card-body p-0">
              {loading ? (
                <div className="text-center p-5 text-muted">
                  Loading meetings...
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0 align-middle">
                    <thead className="table-light">
                      <tr>
                        <th className="px-4">Meeting</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Duration</th>
                        <th className="text-end px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeTab === "created"
                        ? createdMeetings
                        : historyMeetings
                      ).map((meeting) => (
                        <tr key={meeting.meeting_id}>
                          <td className="px-4 fw-medium">
                            {meeting.meeting_title}
                          </td>

                          <td className="text-muted">
                            {meeting.meeting_status}
                          </td>

                          <td className="text-muted">
                            {formatDate(meeting.createdAt)}
                          </td>

                          <td className="text-muted">
                            {formatDuration(meeting.duration_seconds)}
                          </td>

                          <td className="text-end px-4">
                            {activeTab === "created" ? (
                              <>
                                {meeting.meeting_status === "scheduled" && (
                                  <button
                                    className="btn btn-success btn-sm me-2"
                                    onClick={() =>
                                      startMeeting(meeting.meeting_id)
                                    }
                                  >
                                    Start
                                  </button>
                                )}

                                {meeting.meeting_status === "ongoing" && (
                                  <button
                                    className="btn btn-outline-primary btn-sm me-2"
                                    onClick={() =>
                                        // 🛠️ FIX 2: Navigate to the correct route (remove /room)
                                        navigate(`/meeting/${meeting.meeting_id}`)
                                    }
                                  >
                                    Join
                                  </button>
                                )}

                                <button
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() =>
                                    deleteMeeting(meeting.meeting_id)
                                  }
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <button
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() =>
                                  navigate(
                                    `/meeting/${meeting.meeting_id}/ready`
                                  )
                                }
                              >
                                View
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}

                      {(activeTab === "created"
                        ? createdMeetings.length === 0
                        : historyMeetings.length === 0) && (
                        <tr>
                          <td
                            colSpan="5"
                            className="text-center text-muted p-4"
                          >
                            No meetings to show.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

        </main>
      </div>
    </div>
  );
};

export default Dashboard;