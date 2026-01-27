import React from 'react';

const VideoGridToggle = ({ isPinned, onToggle, participantCount }) => {
  return (
    <div className="position-absolute top-3 start-3 z-3">
      <button 
        className={`btn btn-sm ${isPinned ? 'btn-light' : 'btn-outline-light'}`}
        onClick={onToggle}
        title={isPinned ? "Switch to grid view" : "Switch to speaker view"}
      >
        <i className={`bi bi-${isPinned ? 'grid' : 'person-video'}`}></i>
        <span className="ms-2 d-none d-md-inline">
          {isPinned ? 'Grid View' : 'Speaker View'}
        </span>
      </button>
      
      <div className="text-white small mt-2">
        <i className="bi bi-people me-1"></i>
        {participantCount} participant{participantCount !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default VideoGridToggle;