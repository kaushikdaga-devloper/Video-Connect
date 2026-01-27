import React, { useState, useEffect, useMemo } from "react";
import { 
  RoomAudioRenderer,
  useRoomContext,
  useLocalParticipant,
  ParticipantTile,
  useTracks,          
  isTrackReference,
} from "@livekit/components-react";
import { Track } from "livekit-client"; 

// Premium Icons
import { 
  FaMicrophone, FaMicrophoneSlash, 
  FaVideo, FaVideoSlash, 
  FaDesktop, FaPhoneSlash, 
  FaUsers, FaCommentAlt, 
  FaEllipsisH, FaInfoCircle, 
  FaChevronLeft, FaChevronRight, 
  FaShieldAlt, FaThumbtack, FaTimes,
  FaBell 
} from 'react-icons/fa';

import HostControlPanel from "./HostControlPanel";
import ChatPanel from "./ChatPanel";
import ParticipantsSidebar from "./ParticipantsSidebar";

// --- Helper: Timer ---
const formatMeetingTimer = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const MeetingRoomContent = ({
  socket,
  meetingId,
  isHost,
  displayName,
  waitingParticipants = [], 
  onAdmitGuest,
  onRejectGuest,
  onKickParticipant,
  onMuteParticipant,
  onStopVideoParticipant,
  chatEnabled = true,
  messages = [],
  onSendMessage,
  onToggleChat,
  onEndMeeting,
  onRefreshWaitingList,
  onLeave,
  connectionState,
  roomError,
  canUnmute = true,
  remoteMuteRequest = null,
  remoteVideoRequest = null,
  videoStopAllRequest = null,
  onMuteAll,
  onStopVideoAll
}) => {
  // --- UI State ---
  const [activeSidebar, setActiveSidebar] = useState(null); // 'chat', 'participants', 'host'
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [meetingTimer, setMeetingTimer] = useState(0);

  // --- Grid State ---
  const [pageIndex, setPageIndex] = useState(0);
  const [pinnedTrackId, setPinnedTrackId] = useState(null); 

  // --- LiveKit Context ---
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();

  /* =================================================================
     CORE LOGIC: TRACKS & SCREEN SHARE
  ================================================================= */
  const trackRefs = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false }
  );

  // Auto-Spotlight: If a screen share starts, focus on it
  useEffect(() => {
    const screenShare = trackRefs.find(t => t.source === Track.Source.ScreenShare);
    if (screenShare && !pinnedTrackId) {
       const id = screenShare.publication?.trackSid || screenShare.participant.identity;
       setPinnedTrackId(id);
    }
  }, [trackRefs, pinnedTrackId]);

  /* ===============================
     DATA TRANSFORMATION (LiveKit -> Sidebar)
     This converts raw LiveKit data into the format your Sidebar needs
  ================================ */
  const formattedParticipants = useMemo(() => {
    if (!room) return [];

    const allParticipants = [room.localParticipant, ...Array.from(room.remoteParticipants.values())];
    
    return allParticipants.map(p => {
      // Check Host Status (assuming metadata holds 'host' or passed via props for local)
      const isUserHost = p.identity === localParticipant.identity ? isHost : (p.metadata === 'host');
      
      return {
        id: p.identity,
        name: p.name || p.identity,
        isHost: isUserHost,
        isLocal: p.identity === localParticipant.identity,
        isMuted: !p.isMicrophoneEnabled,
        isVideoOff: !p.isCameraEnabled,
        isScreenSharing: p.isScreenShareEnabled
      };
    });
  }, [room, localParticipant, isHost, trackRefs]); // Re-calc when tracks change

  /* ===============================
     ZOOM LOGIC: HOST ENFORCEMENT
  =============================== */
  useEffect(() => {
    const timer = setInterval(() => setMeetingTimer(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!localParticipant) return;
    if (remoteMuteRequest?.mute) localParticipant.setMicrophoneEnabled(false);
    if (remoteVideoRequest?.videoOff) localParticipant.setCameraEnabled(false);
    if (videoStopAllRequest) localParticipant.setCameraEnabled(false);
  }, [remoteMuteRequest, remoteVideoRequest, videoStopAllRequest, localParticipant]);

  /* ===============================
     RESPONSIVE
  =============================== */
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* ===============================
     PAGINATION ENGINE
  =============================== */
  const itemsPerPage = isMobile ? 4 : 6;
  const totalPages = Math.ceil(trackRefs.length / itemsPerPage);
  
  useEffect(() => {
    if (pageIndex >= totalPages && totalPages > 0) setPageIndex(totalPages - 1);
  }, [trackRefs.length, totalPages, pageIndex]);

  const visibleTracks = useMemo(() => {
    if (pinnedTrackId) return trackRefs; 
    const start = pageIndex * itemsPerPage;
    return trackRefs.slice(start, start + itemsPerPage);
  }, [trackRefs, pageIndex, itemsPerPage, pinnedTrackId]);

  const getTrackId = (track) => track.publication?.trackSid || track.participant.identity;

  const togglePin = (track) => {
    const id = getTrackId(track);
    setPinnedTrackId(prev => (prev === id ? null : id));
  };

  const getPinnedTrack = () => {
    return trackRefs.find(t => getTrackId(t) === pinnedTrackId);
  };

  /* ===============================
     RENDERERS (GRID & SPOTLIGHT)
  =============================== */
  const renderGrid = () => {
    const count = visibleTracks.length;
    const gridClass = `grid-layout-${count > 6 ? 'many' : count}`;
    
    return (
      <div className={`smart-grid-container ${gridClass}`}>
        {visibleTracks.map((track) => (
          <div 
            key={getTrackId(track)} 
            className="smart-tile-wrapper"
            onClick={() => togglePin(track)}
          >
            <ParticipantTile 
              trackRef={track} 
              className="zoom-video-obj"
              onParticipantClick={() => togglePin(track)}
            />
          </div>
        ))}
        {count === 0 && (
           <div className="waiting-placeholder">
             <div className="spinner-border text-primary" role="status" />
             <p>Waiting for participants...</p>
           </div>
        )}
      </div>
    );
  };

  const renderSpotlight = () => {
    const pinnedTrack = getPinnedTrack();
    if (!pinnedTrack) { setPinnedTrackId(null); return renderGrid(); }
    
    const myLocalTrack = trackRefs.find(t => t.participant.isLocal && t.source === Track.Source.Camera);
    const isPinnedMine = pinnedTrack.participant.isLocal;

    return (
      <div className="spotlight-mode">
        {/* Main Stage (Big) */}
        <div className="main-stage-video">
           <ParticipantTile trackRef={pinnedTrack} className="zoom-video-obj fit-contain" />
        </div>

        {/* PiP Video: Show Local PiP if I am NOT the main video */}
        {myLocalTrack && !isPinnedMine && (
          <div className="floating-pip">
             <ParticipantTile trackRef={myLocalTrack} className="zoom-video-obj" />
          </div>
        )}

        <button className="btn-unpin-float" onClick={() => setPinnedTrackId(null)}>
           <FaThumbtack className="me-2"/> Unpin
        </button>
      </div>
    );
  };

  if (!room) return <div className="loading-screen">Connecting...</div>;

  return (
    <div className="zoom-master-container">
      
      {/* 1. TOP BAR (Mobile Only) / INFO (Desktop) */}
      {isMobile ? (
        <div className="mobile-header">
           <div className="header-left">
             <FaShieldAlt className="text-success"/>
             {/* Mobile Waiting Room Alert */}
             {isHost && waitingParticipants.length > 0 && <span className="mobile-alert-dot"/>}
           </div>
           <div className="header-center">{formatMeetingTimer(meetingTimer)}</div>
           <div className="header-right"><button className="btn-end-sm" onClick={onLeave}>Leave</button></div>
        </div>
      ) : (
        <div className="desktop-info-badge">
           <FaShieldAlt className="text-success me-2"/>
           <span>ID: {meetingId}</span>
           <span className="mx-2">|</span>
           <span>{formatMeetingTimer(meetingTimer)}</span>
        </div>
      )}

      {/* 2. MAIN FLEX AREA (Stage + Sidebar) */}
      <div className="main-body">
        
        {/* LEFT: Video Stage */}
        <div className="stage-area">
           
           {/* Pagination Left Arrow */}
           {!pinnedTrackId && totalPages > 1 && (
             <button className="nav-arrow left" disabled={pageIndex===0} onClick={()=>setPageIndex(p=>p-1)}>
               <FaChevronLeft/>
             </button>
           )}

           {/* The Video Canvas */}
           <div className="video-canvas">
              {connectionState === "connected" ? (
                 pinnedTrackId ? renderSpotlight() : renderGrid()
              ) : (
                 <div className="connecting-overlay">Joining Room...</div>
              )}
              <RoomAudioRenderer />
           </div>

           {/* Pagination Right Arrow */}
           {!pinnedTrackId && totalPages > 1 && (
             <button className="nav-arrow right" disabled={pageIndex===totalPages-1} onClick={()=>setPageIndex(p=>p+1)}>
               <FaChevronRight/>
             </button>
           )}

           {/* DESKTOP BOTTOM DOCK */}
           {!isMobile && (
             <div className="dock-wrapper">
               <div className="glass-toolbar">
                 {/* Mic Control */}
                 <button className={`tool-btn ${!localParticipant.isMicrophoneEnabled?'is-off':''}`} 
                         onClick={() => localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled)}>
                    {localParticipant.isMicrophoneEnabled ? <FaMicrophone/> : <FaMicrophoneSlash/>}
                    <span>Mute</span>
                 </button>
                 
                 {/* Camera Control */}
                 <button className={`tool-btn ${!localParticipant.isCameraEnabled?'is-off':''}`}
                         onClick={() => localParticipant.setCameraEnabled(!localParticipant.isCameraEnabled)}>
                    {localParticipant.isCameraEnabled ? <FaVideo/> : <FaVideoSlash/>}
                    <span>Video</span>
                 </button>

                 <div className="divider" />

                 {/* Participants Toggle + Waiting Room Alert */}
                 <button className={`tool-btn ${activeSidebar==='participants'?'active':''}`} 
                         onClick={()=>setActiveSidebar(activeSidebar==='participants'?null:'participants')}>
                    <FaUsers size={20}/>
                    <span>Participants</span>
                    <span className="badge-count">{trackRefs.length}</span>
                    {/* RED BADGE LOGIC */}
                    {isHost && waitingParticipants.length > 0 && (
                      <span className="badge-alert">{waitingParticipants.length}</span>
                    )}
                 </button>

                 {/* Chat Toggle */}
                 <button className={`tool-btn ${activeSidebar==='chat'?'active':''}`}
                         onClick={()=>setActiveSidebar(activeSidebar==='chat'?null:'chat')}>
                    <FaCommentAlt size={18}/>
                    <span>Chat</span>
                    {messages.length > 0 && <span className="badge-dot" />}
                 </button>

                 {/* Screen Share Button */}
                 <button 
                    className={`tool-btn ${localParticipant.isScreenShareEnabled ? 'text-danger' : 'text-success'}`} 
                    onClick={() => localParticipant.setScreenShareEnabled(!localParticipant.isScreenShareEnabled)}
                 >
                    <FaDesktop size={20}/>
                    <span>{localParticipant.isScreenShareEnabled ? "Stop Share" : "Share Screen"}</span>
                 </button>

                 {/* Host Security Toggle */}
                 {isHost && (
                   <button className={`tool-btn text-warning ${activeSidebar==='host'?'active':''}`}
                           onClick={()=>setActiveSidebar(activeSidebar==='host'?null:'host')}>
                      <FaShieldAlt size={20}/>
                      <span>Security</span>
                      {waitingParticipants.length > 0 && <span className="badge-dot-warning" />}
                   </button>
                 )}

                 <div className="divider" />

                 <button className="tool-btn end-btn" onClick={onLeave}>
                    <FaPhoneSlash/>
                    <span>End</span>
                 </button>
               </div>
             </div>
           )}
        </div>

        {/* RIGHT: Sidebar (Restored for Desktop) */}
        {!isMobile && activeSidebar && (
           <div className="right-sidebar">
              <div className="sidebar-header">
                 <h5>
                   {activeSidebar === 'chat' && 'Chat'}
                   {activeSidebar === 'participants' && `Participants (${trackRefs.length})`}
                   {activeSidebar === 'host' && 'Host Controls'}
                 </h5>
                 <button className="close-btn" onClick={()=>setActiveSidebar(null)}><FaTimes/></button>
              </div>
              
              {/* Alert Banner inside Sidebar */}
              {isHost && waitingParticipants.length > 0 && (activeSidebar === 'participants' || activeSidebar === 'host') && (
                 <div className="waiting-room-banner" onClick={() => setActiveSidebar('host')}>
                    <FaBell /> {waitingParticipants.length} waiting to join
                 </div>
              )}

              <div className="sidebar-content-scroll">
                 {activeSidebar === 'chat' && (
                    <ChatPanel messages={messages} onSendMessage={onSendMessage} disabled={!chatEnabled} displayName={displayName} />
                 )}
                 {/* 🔥 UPDATED: Passing socket, meetingId, and formatted participants */}
                 {activeSidebar === 'participants' && (
                    <ParticipantsSidebar 
                       participants={formattedParticipants}
                       isHost={isHost}
                       socket={socket}           // Critical for Buttons
                       meetingId={meetingId}     // Critical for Buttons
                       onKickParticipant={onKickParticipant}
                       onMuteParticipant={onMuteParticipant}
                       onToggleVideo={onStopVideoParticipant}
                    />
                 )}
                 {activeSidebar === 'host' && (
                    <HostControlPanel 
                       waitingParticipants={waitingParticipants}
                       onAdmitGuest={onAdmitGuest}
                       onRejectGuest={onRejectGuest}
                       chatEnabled={chatEnabled}
                       onToggleChat={onToggleChat}
                       onEndMeeting={onEndMeeting}
                       meetingId={meetingId}
                       socket={socket}
                       onMuteAll={onMuteAll}
                       onStopVideoAll={onStopVideoAll}
                       onRefreshWaitingList={onRefreshWaitingList}
                    />
                 )}
              </div>
           </div>
        )}
      </div>

      {/* 3. MOBILE UI LAYERS */}
      {isMobile && (
        <>
          {/* Floating Action Buttons */}
          <div className="mobile-fab-container">
             <button className={`fab ${!localParticipant.isMicrophoneEnabled?'off':''}`}
                     onClick={() => localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled)}>
                {localParticipant.isMicrophoneEnabled ? <FaMicrophone/> : <FaMicrophoneSlash/>}
             </button>
             <button className={`fab ${!localParticipant.isCameraEnabled?'off':''}`}
                     onClick={() => localParticipant.setCameraEnabled(!localParticipant.isCameraEnabled)}>
                {localParticipant.isCameraEnabled ? <FaVideo/> : <FaVideoSlash/>}
             </button>
          </div>

          {/* Bottom Nav */}
          <div className="mobile-nav-bar">
             <div className="nav-item" onClick={()=>setActiveSidebar('chat')}>
                <FaCommentAlt /><span>Chat</span>
                {messages.length > 0 && <span className="nav-dot"/>}
             </div>
             <div className="nav-item" onClick={()=>setActiveSidebar('participants')}>
                <FaUsers /><span>People</span>
                {isHost && waitingParticipants.length > 0 && <span className="nav-alert-badge">{waitingParticipants.length}</span>}
             </div>
             <div className="nav-item text-success" onClick={() => localParticipant.setScreenShareEnabled(!localParticipant.isScreenShareEnabled)}>
                <FaDesktop /><span>Share</span>
             </div>
             <div className="nav-item" onClick={()=>setActiveSidebar('host')}>
                <FaEllipsisH /><span>More</span>
                {isHost && waitingParticipants.length > 0 && <span className="nav-dot"/>}
             </div>
          </div>

          {/* Mobile Sheet (Drawer) */}
          {activeSidebar && (
             <div className="mobile-sheet-overlay">
                <div className="mobile-sheet">
                   <div className="sheet-header">
                      <h5>{activeSidebar.toUpperCase()}</h5>
                      <button onClick={()=>setActiveSidebar(null)}>Close</button>
                   </div>
                   <div className="sheet-body">
                      {activeSidebar === 'chat' && <ChatPanel messages={messages} onSendMessage={onSendMessage} disabled={!chatEnabled} displayName={displayName} />}
                      {/* 🔥 UPDATED: Passing socket & meetingId here too for Mobile */}
                      {activeSidebar === 'participants' && (
                          <ParticipantsSidebar 
                            participants={formattedParticipants} 
                            isHost={isHost} 
                            socket={socket}
                            meetingId={meetingId}
                            onKickParticipant={onKickParticipant} 
                            onMuteParticipant={onMuteParticipant} 
                            onToggleVideo={onStopVideoParticipant} 
                          />
                      )}
                      {activeSidebar === 'host' && <HostControlPanel waitingParticipants={waitingParticipants} onAdmitGuest={onAdmitGuest} onRejectGuest={onRejectGuest} chatEnabled={chatEnabled} onToggleChat={onToggleChat} onEndMeeting={onEndMeeting} meetingId={meetingId} socket={socket} onMuteAll={onMuteAll} onStopVideoAll={onStopVideoAll} onRefreshWaitingList={onRefreshWaitingList} isMobile={true}/>}
                   </div>
                </div>
             </div>
          )}
        </>
      )}
    </div>
  );
};

export default MeetingRoomContent;