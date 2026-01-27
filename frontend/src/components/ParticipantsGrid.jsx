import React, { useState } from "react";
import {
  GridLayout,
  ParticipantTile,
  useParticipants,
} from "@livekit/components-react";

export default function ParticipantsGrid({ pinnedParticipant = null, onPinParticipant = () => {} }) {
  const participants = useParticipants();
  const [isGridMode, setIsGridMode] = useState(!pinnedParticipant);

  // If no participants, show placeholder
  if (!participants || participants.length === 0) {
    return (
      <div className="h-100 w-100 d-flex flex-column align-items-center justify-content-center bg-dark text-white">
        <div className="rounded-circle bg-secondary bg-opacity-25 p-4 mb-4">
          <i className="bi bi-camera-video-off" style={{ fontSize: '3rem' }}></i>
        </div>
        <h5 className="mb-2">Waiting for participants...</h5>
        <p className="text-muted text-center px-4">
          Share the meeting link with others to invite them
        </p>
      </div>
    );
  }

  // Pinned view - one main participant, others in sidebar
  if (pinnedParticipant && !isGridMode) {
    const otherParticipants = participants.filter(p => p.identity !== pinnedParticipant.identity);
    
    return (
      <div className="h-100 d-flex flex-column flex-md-row gap-3">
        {/* Main pinned participant */}
        <div className="flex-grow-1 position-relative rounded overflow-hidden bg-dark">
          <ParticipantTile
            key={pinnedParticipant.identity}
            participant={pinnedParticipant}
          />
          <div className="position-absolute top-3 end-3">
            <button 
              className="btn btn-sm btn-light"
              onClick={() => onPinParticipant(null)}
              title="Unpin"
            >
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        </div>
        
        {/* Sidebar with other participants */}
        <div className="d-flex flex-md-column flex-row gap-2 overflow-auto" style={{ maxHeight: '100%' }}>
          {otherParticipants.map((participant) => (
            <div 
              key={participant.identity} 
              className="position-relative rounded overflow-hidden bg-dark"
              style={{ minWidth: '160px', height: '120px' }}
              onClick={() => onPinParticipant(participant)}
            >
              <ParticipantTile
                participant={participant}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Grid view - all participants in grid
  return (
    <div className="h-100 w-100">
      <GridLayout participants={participants}>
        {(participant) => (
          <div 
            key={participant.identity}
            className="position-relative h-100"
            onClick={() => onPinParticipant(participant)}
            style={{ cursor: 'pointer' }}
          >
            <ParticipantTile
              participant={participant}
            />
            {participant.isLocal && (
              <div className="position-absolute bottom-3 start-3">
                <span className="badge bg-primary">You</span>
              </div>
            )}
          </div>
        )}
      </GridLayout>
    </div>
  );
}