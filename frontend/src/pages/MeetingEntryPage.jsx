import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";

const MeetingEntryPage = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const resolveJoin = async () => {
      try {
        const res = await fetch("http://localhost:8000/meeting/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            meeting_id
          })
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Unable to join meeting");
        }

        // 🔑 DECISION POINT
        if (data.join_policy === "waiting_room") {
          navigate(`/meeting/${meeting_id}/waiting`, { replace: true });
        } else {
          navigate(`/meeting/${meeting_id}/room`, { replace: true });
        }

      } catch (error) {
        alert(error.message);
        navigate("/dashboard");
      }
    };

    resolveJoin();
  }, [meeting_id, navigate]);

  return (
    <div className="container-fluid auth-wrapper bg-light d-flex justify-content-center align-items-center">
      <div className="text-muted">Joining meeting...</div>
    </div>
  );
};

export default MeetingEntryPage;
