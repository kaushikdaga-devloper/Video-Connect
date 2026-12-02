import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, getAuthHeaders } from "../utils/api";

const Dashboard = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [activeTab, setActiveTab] = useState("created");
  const [loading, setLoading] = useState(true);
  const [recreatingMeetingId, setRecreatingMeetingId] = useState(null);

  /* ===============================
     FETCH USER
  =============================== */
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API_URL}/me`, {
          method: "GET",
          credentials: "include",
          headers: getAuthHeaders(),
        });

        if (!res.ok) return;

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
  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_URL}/meeting/history`,
        { credentials: "include", headers: getAuthHeaders() }
      );

      if (!res.ok) {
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
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  /* ===============================
     HELPERS
  =============================== */
  const formatDuration = (seconds) => {
    if (seconds == null || !Number.isFinite(Number(seconds))) return "Not recorded";
    if (Number(seconds) < 60) return "<1 min";
    const mins = Math.floor(Number(seconds) / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs > 0) return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
    return `${remMins}m`;
  };

  const formatDate = (dateStr) =>
    dateStr
      ? new Date(dateStr).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Not recorded";

  /* ===============================
     HOST ACTIONS
  =============================== */
  const startMeeting = async (meeting_id) => {
    try {
      const res = await fetch(
        `${API_URL}/meeting/${meeting_id}/start`,
        {
          method: "POST",
          credentials: "include",
          headers: getAuthHeaders(),
        }
      );
      const data = await res.json();

      if (res.status === 409) {
        await fetchMeetings();
        navigate(`/meeting/${meeting_id}`);
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to start meeting");
      }

      await fetchMeetings();
      navigate(`/meeting/${meeting_id}`); 
    } catch (error) {
      alert(error.message || "Failed to start meeting");
    }
  };

  const deleteMeeting = async (meeting_id) => {
    if (!window.confirm("Delete this meeting?")) return;

    try {
      const res = await fetch(
        `${API_URL}/meeting/${meeting_id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: getAuthHeaders(),
        }
      );

      if (!res.ok) {
        alert("Failed to delete meeting");
        return;
      }

      fetchMeetings(); // Refresh list
    } catch {
      alert("Failed to delete meeting");
    }
  };

  const recreateMeeting = async (meetingId) => {
    setRecreatingMeetingId(meetingId);
    try {
      const res = await fetch(`${API_URL}/meeting/${meetingId}/recreate`, {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders(),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to create a similar meeting");
      }

      navigate(`/meeting/${data.meeting_id}/ready`);
    } catch (error) {
      alert(error.message || "Unable to create a similar meeting");
    } finally {
      setRecreatingMeetingId(null);
    }
  };

  /* ===============================
     FILTERS
  =============================== */
  // 'created' shows scheduled and ongoing
  const createdMeetings = meetings.filter(
    (m) => ["scheduled", "ongoing"].includes(m.meeting_status)
  );

  // 'history' shows ended and expired
  const historyMeetings = meetings.filter(
    (m) => ["ended", "expired", "deleted"].includes(m.meeting_status)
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

          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
                <h2 className="fw-bold mb-1">
                    👋 Hi, {username || "there"}
                </h2>
                <p className="text-muted mb-0">
                    Manage your meetings
                </p>
            </div>
            {/* Added Refresh Button for Debugging */}
            <button className="btn btn-outline-secondary btn-sm" onClick={fetchMeetings}>
                ↻ Refresh List
            </button>
          </div>

          <div className="nav nav-pills d-lg-none mb-4" aria-label="Meeting sections">
            <button
              className={`nav-link flex-fill ${activeTab === "created" ? "active" : "text-dark"}`}
              onClick={() => setActiveTab("created")}
            >
              Created
            </button>
            <button
              className={`nav-link flex-fill ${activeTab === "history" ? "active" : "text-dark"}`}
              onClick={() => setActiveTab("history")}
            >
              History
            </button>
          </div>

          {/* Actions */}
          <div className="row g-4 mb-5">
            <div className="col-12 col-md-4">
              <div
                className="card shadow-sm h-100 p-4 border-0"
                role="button"
                onClick={() => navigate("/meeting/create")}
              >
                <h5 className="fw-bold">➕ Create Meeting</h5>
                <p className="text-muted mb-0">Start a new meeting</p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div
                className="card shadow-sm h-100 p-4 border-0"
                role="button"
                onClick={() => navigate("/meeting/join")}
              >
                <h5 className="fw-bold">🔗 Join Meeting</h5>
                <p className="text-muted mb-0">Join with ID or link</p>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-0 px-4 py-3">
              <h5 className="fw-bold mb-0">
                {activeTab === "created" ? "Created Meetings" : "Meeting History"}
              </h5>
            </div>

            <div className="card-body p-0">
              {loading ? (
                <div className="text-center p-5 text-muted">
                  <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                  Loading meetings...
                </div>
              ) : activeTab === "history" ? (
                historyMeetings.length === 0 ? (
                  <div className="text-center p-5 text-muted">
                    No meeting history yet. Finished meetings will appear here.
                  </div>
                ) : (
                  <div className="row g-3 p-3 p-md-4">
                    {historyMeetings.map((meeting) => (
                      <div className="col-12 col-xl-6" key={meeting.meeting_id}>
                        <article className="h-100 rounded-4 border p-3 p-md-4">
                          <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div className="min-w-0">
                              <h6 className="fw-bold text-break mb-1">
                                {meeting.meeting_title || "Untitled meeting"}
                              </h6>
                              <span className="small text-muted">
                                ID: {meeting.meeting_id}
                              </span>
                            </div>
                            <span className="badge bg-secondary flex-shrink-0">
                              {meeting.meeting_status === "ended"
                                ? "Ended"
                                : meeting.meeting_status === "expired"
                                  ? "Expired"
                                  : "Deleted"}
                            </span>
                          </div>

                          <div className="row g-3 mb-4">
                            <div className="col-6 col-md-4">
                              <div className="small text-muted">Meeting access</div>
                              <div className="fw-semibold">
                                {meeting.join_policy === "waiting_room" ? "Waiting room" : "Open"}
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="small text-muted">Participants</div>
                              <div className="fw-semibold">
                                {meeting.participant_count ?? 0}
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="small text-muted">Peak at once</div>
                              <div className="fw-semibold">
                                {meeting.peak_participant_count ?? 0}
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="small text-muted">Duration</div>
                              <div className="fw-semibold">
                                {formatDuration(meeting.duration_seconds)}
                              </div>
                            </div>
                            <div className="col-12 col-md-8">
                              <div className="small text-muted">
                                {meeting.ended_at ? "Ended" : "Created"}
                              </div>
                              <div className="fw-semibold">
                                {formatDate(meeting.ended_at || meeting.createdAt)}
                              </div>
                            </div>
                          </div>

                          <div className="d-flex flex-column flex-sm-row gap-2">
                            <button
                              className="btn btn-primary flex-grow-1"
                              onClick={() => recreateMeeting(meeting.meeting_id)}
                              disabled={recreatingMeetingId !== null}
                            >
                              {recreatingMeetingId === meeting.meeting_id
                                ? "Creating..."
                                : "Create similar meeting"}
                            </button>
                            <button
                              className="btn btn-outline-secondary"
                              onClick={() => navigate(`/meeting/${meeting.meeting_id}/ready`)}
                            >
                              Details
                            </button>
                          </div>
                        </article>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0 align-middle">
                    <thead className="table-light">
                      <tr>
                        <th className="px-4">Meeting</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Access</th>
                        <th className="text-end px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {createdMeetings.map((meeting) => (
                        <tr key={meeting.meeting_id}>
                          <td className="px-4 fw-medium">
                            {meeting.meeting_title}
                          </td>

                          <td className="text-muted">
                            {meeting.meeting_status === "ongoing" ? (
                                <span className="badge bg-success">Live</span>
                            ) : (
                                <span className="badge bg-secondary">Scheduled</span>
                            )}
                          </td>

                          <td className="text-muted">
                            {formatDate(meeting.createdAt)}
                          </td>

                          <td className="text-muted">
                            {meeting.join_policy === "waiting_room" ? "Waiting room" : "Open"}
                          </td>

                          <td className="text-end px-4">
                            {meeting.meeting_status === "scheduled" && (
                              <button
                                className="btn btn-success btn-sm me-2"
                                onClick={() => startMeeting(meeting.meeting_id)}
                              >
                                Start
                              </button>
                            )}

                            {meeting.meeting_status === "ongoing" && (
                              <button
                                className="btn btn-outline-primary btn-sm me-2"
                                onClick={() => navigate(`/meeting/${meeting.meeting_id}`)}
                              >
                                Join
                              </button>
                            )}

                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => deleteMeeting(meeting.meeting_id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}

                      {createdMeetings.length === 0 && (
                        <tr>
                          <td colSpan="5" className="text-center text-muted p-4">
                            No created meetings found.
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