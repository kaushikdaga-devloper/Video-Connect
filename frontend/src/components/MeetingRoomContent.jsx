import React, { useState, useEffect, useMemo } from "react";
import { 
  RoomAudioRenderer,
  useRoomContext,
  useLocalParticipant,
  useTracks,          
} from "@livekit/components-react";
import { RoomEvent, Track } from "livekit-client";
import ParticipantTile from "./ParticipantTile";

// Premium Icons
import { 
  FaMicrophone, FaMicrophoneSlash, 
  FaVideo, FaVideoSlash, 
  FaDesktop, FaPhoneSlash, 
  FaUsers, FaCommentAlt, 
  FaEllipsisH, FaInfoCircle, 
  FaChevronLeft, FaChevronRight, 
  FaShieldAlt, FaThumbtack, FaTimes,
  FaBell, FaExpand, FaCompress, FaSearchMinus, FaSearchPlus, FaUndo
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
  activeParticipants = [],
  participantPermissions = {},
  hostParticipantId = null,
  roomSettings = {},
  mediaPermissions = { audio: true, video: true, screenShare: false },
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
  serverUrl,
  token,
  startedAt,
  elapsedSeconds = 0,
  canUnmute = true,
  remoteMuteRequest = null,
  remoteVideoRequest = null,
  videoStopAllRequest = null,
  onMuteAll,
  onStopVideoAll,
  onToggleVideoAll,
  onToggleScreenShareAll,
  onToggleParticipantScreenShare,
  onAssignHost,
}) => {
  // --- UI State ---
  const [activeSidebar, setActiveSidebar] = useState(null); // 'chat', 'participants', 'host'
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [meetingTimer, setMeetingTimer] = useState(0);
  const displayedSeconds = startedAt ? elapsedSeconds + meetingTimer : meetingTimer;

  // --- Grid State ---
  const [pageIndex, setPageIndex] = useState(0);
  const [pinnedTrackId, setPinnedTrackId] = useState(null);
  const [isGalleryMode, setIsGalleryMode] = useState(false);
  const [activeSpeakerIds, setActiveSpeakerIds] = useState([]);
  const [presentationZoom, setPresentationZoom] = useState(1);
  const [presentationOffset, setPresentationOffset] = useState({ x: 0, y: 0 });
  const [isPresentationDragging, setIsPresentationDragging] = useState(false);
  const [presentationError, setPresentationError] = useState("");
  const [isPresentationFullscreen, setIsPresentationFullscreen] = useState(false);
  const [reconnectError, setReconnectError] = useState("");
  const [isReconnecting, setIsReconnecting] = useState(false);
  const presentationStageRef = React.useRef(null);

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

  const getTrackId = (track) => track.publication?.trackSid || `${track.participant.identity}-${track.source}`;

  useEffect(() => {
    if (!room) return undefined;
    const updateActiveSpeakers = (speakers) => setActiveSpeakerIds(speakers.map((speaker) => speaker.identity));
    updateActiveSpeakers(room.activeSpeakers);
    room.on(RoomEvent.ActiveSpeakersChanged, updateActiveSpeakers);
    return () => room.off(RoomEvent.ActiveSpeakersChanged, updateActiveSpeakers);
  }, [room]);

  /* ===============================
     DATA TRANSFORMATION (LiveKit -> Sidebar)
     This converts raw LiveKit data into the format your Sidebar needs
  ================================ */
  const formattedParticipants = room
    ? [room.localParticipant, ...Array.from(room.remoteParticipants.values())].map((p) => {
      const runtimeParticipant = activeParticipants.find((participant) => participant.participantId === p.identity);
      const permissions = participantPermissions[p.identity] || {};
      const isUserHost = p.identity === hostParticipantId || (p.identity === localParticipant.identity && isHost);
      
      return {
        id: p.identity,
        userId: runtimeParticipant?.userId,
        canTransferHost: Boolean(runtimeParticipant?.userId && runtimeParticipant.userId !== p.identity),
        name: p.name || p.identity,
        isHost: isUserHost,
        isLocal: p.identity === localParticipant.identity,
        isMuted: !p.isMicrophoneEnabled,
        isVideoOff: !p.isCameraEnabled,
        isScreenSharing: p.isScreenShareEnabled,
        screenShareAllAllowed: Boolean(roomSettings.allowScreenShareAll),
        screenShareAllowed: isUserHost || roomSettings.allowScreenShareAll || permissions.screenShareAllowed,
      };
    })
    : [];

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

  useEffect(() => {
    const updateFullscreenState = () => {
      setIsPresentationFullscreen(document.fullscreenElement === presentationStageRef.current);
    };
    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

  /* ===============================
     PAGINATION ENGINE
  =============================== */
  const screenShareTrack = trackRefs.find((track) => track.source === Track.Source.ScreenShare);
  const activeSpeakerTrack = activeSpeakerIds
    .map((identity) => trackRefs.find((track) => (
      track.source === Track.Source.Camera && track.participant.identity === identity
    )))
    .find(Boolean);
  const automaticFocusTrack = screenShareTrack || activeSpeakerTrack;
  const focusedTrackId = pinnedTrackId || (!isGalleryMode && automaticFocusTrack ? getTrackId(automaticFocusTrack) : null);
  const focusedTrack = trackRefs.find((track) => getTrackId(track) === focusedTrackId) || null;
  const hasFocusedTrack = Boolean(focusedTrack);
  const orderedTracks = useMemo(() => [...trackRefs].sort((left, right) => (
    Number(activeSpeakerIds.includes(right.participant.identity)) - Number(activeSpeakerIds.includes(left.participant.identity))
  )), [trackRefs, activeSpeakerIds]);
  const itemsPerPage = isMobile ? 4 : 6;
  const totalPages = Math.ceil(orderedTracks.length / itemsPerPage);
  
  useEffect(() => {
    if (pageIndex >= totalPages && totalPages > 0) setPageIndex(totalPages - 1);
  }, [trackRefs.length, totalPages, pageIndex]);

  const visibleTracks = useMemo(() => {
    const start = pageIndex * itemsPerPage;
    return orderedTracks.slice(start, start + itemsPerPage);
  }, [orderedTracks, pageIndex, itemsPerPage]);

  useEffect(() => {
    if (pinnedTrackId && !trackRefs.some((track) => getTrackId(track) === pinnedTrackId)) {
      setPinnedTrackId(null);
    }
  }, [pinnedTrackId, trackRefs]);

  const togglePin = (track) => {
    const id = getTrackId(track);
    setIsGalleryMode(false);
    setPinnedTrackId(prev => (prev === id ? null : id));
  };

  const changePresentationZoom = (nextZoom) => {
    const zoom = Math.min(2.5, Math.max(1, nextZoom));
    setPresentationZoom(zoom);
    if (zoom === 1) setPresentationOffset({ x: 0, y: 0 });
  };

  const handlePresentationPointerDown = (event) => {
    if (presentationZoom <= 1 || event.target.closest(".presentation-controls")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPresentationDragging(true);
  };

  const handlePresentationPointerMove = (event) => {
    if (!isPresentationDragging || !presentationStageRef.current) return;
    const { width, height } = presentationStageRef.current.getBoundingClientRect();
    const maxX = width * (presentationZoom - 1) / 2;
    const maxY = height * (presentationZoom - 1) / 2;
    setPresentationOffset((current) => ({
      x: Math.max(-maxX, Math.min(maxX, current.x + event.movementX)),
      y: Math.max(-maxY, Math.min(maxY, current.y + event.movementY)),
    }));
  };

  const endPresentationDrag = (event) => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsPresentationDragging(false);
  };

  const togglePresentationFullscreen = async () => {
    const stage = presentationStageRef.current;
    if (!stage) return;
    setPresentationError("");

    try {
      if (document.fullscreenElement === stage) {
        await document.exitFullscreen();
      } else if (stage.requestFullscreen) {
        await stage.requestFullscreen();
      } else {
        setPresentationError("Fullscreen is not supported by this browser.");
      }
    } catch (error) {
      setPresentationError(error.message || "Unable to open the presentation fullscreen.");
    }
  };

  const reconnect = async () => {
    if (!serverUrl || !token || isReconnecting) return;
    setIsReconnecting(true);
    setReconnectError("");
    try {
      await room.connect(serverUrl, token);
    } catch (error) {
      setReconnectError(error.message || "Unable to reconnect. Please try again.");
    } finally {
      setIsReconnecting(false);
    }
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
          >
            <ParticipantTile 
              trackRef={track} 
              className="zoom-video-obj"
              isSpeaking={activeSpeakerIds.includes(track.participant.identity)}
              isPinned={getTrackId(track) === pinnedTrackId}
              isHost={track.participant.identity === hostParticipantId}
              onTileClick={() => togglePin(track)}
              onPinClick={() => togglePin(track)}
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
    if (!focusedTrack) return renderGrid();
    
    const myLocalTrack = trackRefs.find(t => t.participant.isLocal && t.source === Track.Source.Camera);
    const isPinnedMine = focusedTrack.participant.isLocal;

    return (
      <div className="spotlight-mode">
        <div className="main-stage-video">
          {focusedTrack.source === Track.Source.ScreenShare ? (
            <div
              ref={presentationStageRef}
              className={`presentation-viewport ${presentationZoom > 1 ? "is-zoomed" : ""} ${isPresentationDragging ? "is-dragging" : ""}`}
              onPointerDown={handlePresentationPointerDown}
              onPointerMove={handlePresentationPointerMove}
              onPointerUp={endPresentationDrag}
              onPointerCancel={endPresentationDrag}
            >
              <div
                className="presentation-content"
                style={{
                  transform: `translate(${presentationOffset.x}px, ${presentationOffset.y}px) scale(${presentationZoom})`,
                }}
              >
                <ParticipantTile
                  trackRef={focusedTrack}
                  isSpeaking={activeSpeakerIds.includes(focusedTrack.participant.identity)}
                  isPinned={Boolean(pinnedTrackId)}
                  isHost={focusedTrack.participant.identity === hostParticipantId}
                  onPinClick={() => togglePin(focusedTrack)}
                  isScreenSharing
                />
              </div>
              <div className="presentation-controls" role="toolbar" aria-label="Shared presentation controls">
                <button
                  type="button"
                  onClick={() => changePresentationZoom(presentationZoom - 0.25)}
                  disabled={presentationZoom <= 1}
                  aria-label="Zoom out of shared presentation"
                  title="Zoom out"
                >
                  <FaSearchMinus />
                </button>
                <span aria-live="polite">{Math.round(presentationZoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() => changePresentationZoom(presentationZoom + 0.25)}
                  disabled={presentationZoom >= 2.5}
                  aria-label="Zoom in on shared presentation"
                  title="Zoom in"
                >
                  <FaSearchPlus />
                </button>
                <button
                  type="button"
                  onClick={() => changePresentationZoom(1)}
                  disabled={presentationZoom === 1 && presentationOffset.x === 0 && presentationOffset.y === 0}
                  aria-label="Reset presentation zoom"
                  title="Reset zoom"
                >
                  <FaUndo />
                </button>
                <button
                  type="button"
                  onClick={togglePresentationFullscreen}
                  aria-label={isPresentationFullscreen ? "Exit fullscreen presentation" : "Expand presentation fullscreen"}
                  title={isPresentationFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isPresentationFullscreen ? <FaCompress /> : <FaExpand />}
                </button>
              </div>
              {presentationZoom > 1 && <span className="presentation-hint">Drag to move around the slide</span>}
              {presentationError && <span className="presentation-error" role="alert">{presentationError}</span>}
            </div>
          ) : (
            <ParticipantTile
              trackRef={focusedTrack}
              isSpeaking={activeSpeakerIds.includes(focusedTrack.participant.identity)}
              isPinned={Boolean(pinnedTrackId)}
              isHost={focusedTrack.participant.identity === hostParticipantId}
              onTileClick={() => togglePin(focusedTrack)}
              onPinClick={() => togglePin(focusedTrack)}
            />
          )}
        </div>

        {myLocalTrack && !isPinnedMine && (
          <div className="floating-pip">
            <ParticipantTile
              trackRef={myLocalTrack}
              isHost={myLocalTrack.participant.identity === hostParticipantId}
              onTileClick={() => togglePin(myLocalTrack)}
              onPinClick={() => togglePin(myLocalTrack)}
            />
          </div>
        )}

        <div className="spotlight-filmstrip" aria-label="Other meeting participants">
          {totalPages > 1 && (
            <button
              type="button"
              className="filmstrip-nav"
              onClick={() => setPageIndex((page) => Math.max(0, page - 1))}
              disabled={pageIndex === 0}
              aria-label="Previous participant thumbnails"
            >
              <FaChevronLeft />
            </button>
          )}
          {visibleTracks.filter((track) => getTrackId(track) !== getTrackId(focusedTrack)).map((track) => (
            <div
              key={getTrackId(track)}
              className="filmstrip-tile"
              role="button"
              tabIndex={0}
              onClick={() => {
                setIsGalleryMode(false);
                setPinnedTrackId(getTrackId(track));
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setIsGalleryMode(false);
                  setPinnedTrackId(getTrackId(track));
                }
              }}
              aria-label={`Focus ${track.participant.name || track.participant.identity}`}
            >
              <ParticipantTile
                trackRef={track}
                compact
                isSpeaking={activeSpeakerIds.includes(track.participant.identity)}
                isHost={track.participant.identity === hostParticipantId}
              />
            </div>
          ))}
          {totalPages > 1 && (
            <button
              type="button"
              className="filmstrip-nav"
              onClick={() => setPageIndex((page) => Math.min(totalPages - 1, page + 1))}
              disabled={pageIndex === totalPages - 1}
              aria-label="Next participant thumbnails"
            >
              <FaChevronRight />
            </button>
          )}
        </div>

        <button className="btn-unpin-float" onClick={() => {
          setPinnedTrackId(null);
          setIsGalleryMode(true);
        }}>
          <FaThumbtack className="me-2" /> Grid view
        </button>
      </div>
    );
  };

  if (!room) return <div className="loading-screen">Connecting...</div>;

  return (
    <div className="meeting-experience">
      
      <header className="meeting-header">
        <div className="meeting-brand">
          <span className="brand-mark"><FaVideo /></span>
          <div className="brand-copy">
            <strong>Video Connect</strong>
            <span>Meeting {meetingId}</span>
          </div>
        </div>
        <div className="meeting-live-status">
          <span className={`connection-indicator ${connectionState === "connected" ? "is-live" : connectionState === "error" ? "is-error" : "is-connecting"}`}>
            <span />{connectionState === "connected" ? "Connected" : connectionState === "error" ? "Reconnecting" : "Connecting"}
          </span>
          <time dateTime={startedAt || undefined}>{formatMeetingTimer(displayedSeconds)}</time>
        </div>
        <div className="meeting-header-actions">
          {isHost && <span className="meeting-role"><FaShieldAlt /> Host</span>}
          {isHost && waitingParticipants.length > 0 && (
            <button
              type="button"
              className="waiting-count"
              onClick={() => setActiveSidebar("host")}
              aria-label={`${waitingParticipants.length} participants waiting`}
            >
              <FaBell /> {waitingParticipants.length} waiting
            </button>
          )}
        </div>
      </header>

      <div className="main-body">
        <div className="stage-area">
          <div className="stage-caption">
            <span>{hasFocusedTrack ? (focusedTrack.source === Track.Source.ScreenShare ? "Screen share" : "Active speaker") : "Gallery view"}</span>
            <span>
              {formattedParticipants.length} {formattedParticipants.length === 1 ? "person" : "people"}
              {totalPages > 1 && ` · ${pageIndex + 1} of ${totalPages}`}
            </span>
            {isGalleryMode && automaticFocusTrack && (
              <button type="button" className="follow-speaker-button" onClick={() => setIsGalleryMode(false)}>
                <FaThumbtack /> Spotlight
              </button>
            )}
          </div>

          {!hasFocusedTrack && totalPages > 1 && (
            <button
              type="button"
              className="nav-arrow left"
              disabled={pageIndex === 0}
              onClick={() => setPageIndex((page) => page - 1)}
              aria-label="Previous participants"
            >
              <FaChevronLeft />
            </button>
          )}

          <div className="video-canvas">
            {connectionState === "connected" ? (
              hasFocusedTrack ? renderSpotlight() : renderGrid()
            ) : (
              <div className="connecting-overlay">
                {connectionState === "error" ? (
                  <>
                    <span>{reconnectError || roomError || "Media connection lost."}</span>
                    <button type="button" onClick={reconnect} disabled={isReconnecting}>
                      {isReconnecting ? "Reconnecting..." : "Reconnect"}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="connection-spinner" />
                    <span>Connecting to meeting...</span>
                  </>
                )}
              </div>
            )}
            {roomError && <div className="room-error-banner" role="alert">{roomError}</div>}
            <RoomAudioRenderer />
          </div>

          {!hasFocusedTrack && totalPages > 1 && (
            <button
              type="button"
              className="nav-arrow right"
              disabled={pageIndex === totalPages - 1}
              onClick={() => setPageIndex((page) => page + 1)}
              aria-label="Next participants"
            >
              <FaChevronRight />
            </button>
          )}

          <div className={`dock-wrapper ${isMobile ? "is-mobile" : ""}`}>
            <div className="glass-toolbar" role="toolbar" aria-label="Meeting controls">
              <button
                type="button"
                className={`tool-btn ${!localParticipant.isMicrophoneEnabled ? "is-off" : ""}`}
                disabled={!isHost && (!mediaPermissions.audio || !canUnmute)}
                onClick={() => localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled)}
                aria-pressed={localParticipant.isMicrophoneEnabled}
                title={!isHost && !canUnmute ? "The host has muted all participants" : !isHost && !mediaPermissions.audio ? "The host has disabled participant audio" : undefined}
              >
                {localParticipant.isMicrophoneEnabled ? <FaMicrophone /> : <FaMicrophoneSlash />}
                <span>{localParticipant.isMicrophoneEnabled ? "Mute" : "Unmute"}</span>
              </button>

              <button
                type="button"
                className={`tool-btn ${!localParticipant.isCameraEnabled ? "is-off" : ""}`}
                disabled={!isHost && !mediaPermissions.video}
                onClick={() => localParticipant.setCameraEnabled(!localParticipant.isCameraEnabled)}
                aria-pressed={localParticipant.isCameraEnabled}
                title={!isHost && !mediaPermissions.video ? "The host has disabled participant video" : undefined}
              >
                {localParticipant.isCameraEnabled ? <FaVideo /> : <FaVideoSlash />}
                <span>{localParticipant.isCameraEnabled ? "Stop video" : "Start video"}</span>
              </button>

              <button
                type="button"
                className={`tool-btn ${activeSidebar === "participants" ? "active" : ""}`}
                onClick={() => setActiveSidebar(activeSidebar === "participants" ? null : "participants")}
                aria-pressed={activeSidebar === "participants"}
              >
                <FaUsers />
                <span>People</span>
                <span className="badge-count">{formattedParticipants.length}</span>
              </button>

              <button
                type="button"
                className={`tool-btn ${activeSidebar === "chat" ? "active" : ""}`}
                onClick={() => setActiveSidebar(activeSidebar === "chat" ? null : "chat")}
                aria-pressed={activeSidebar === "chat"}
              >
                <FaCommentAlt />
                <span>Chat</span>
                {messages.length > 0 && <span className="badge-dot" />}
              </button>

              <button
                type="button"
                className={`tool-btn ${localParticipant.isScreenShareEnabled ? "is-sharing" : ""}`}
                disabled={!isHost && !mediaPermissions.screenShare}
                onClick={() => localParticipant.setScreenShareEnabled(!localParticipant.isScreenShareEnabled)}
                aria-pressed={localParticipant.isScreenShareEnabled}
                title={!isHost && !mediaPermissions.screenShare ? "The host has not allowed screen sharing" : undefined}
              >
                <FaDesktop />
                <span>{localParticipant.isScreenShareEnabled ? "Stop share" : "Share screen"}</span>
              </button>

              {isHost && (
                <button
                  type="button"
                  className={`tool-btn ${activeSidebar === "host" ? "active" : ""}`}
                  onClick={() => setActiveSidebar(activeSidebar === "host" ? null : "host")}
                  aria-pressed={activeSidebar === "host"}
                >
                  <FaShieldAlt />
                  <span>Host</span>
                  {waitingParticipants.length > 0 && <span className="badge-alert">{waitingParticipants.length}</span>}
                </button>
              )}

              <button type="button" className="tool-btn end-btn" onClick={onLeave}>
                <FaPhoneSlash />
                <span>{isHost ? "End" : "Leave"}</span>
              </button>
            </div>
        </div>
          </div>

        {/* RIGHT: Sidebar (Restored for Desktop) */}
        {!isMobile && activeSidebar && (activeSidebar !== 'host' || isHost) && (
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
                       onToggleScreenShare={onToggleParticipantScreenShare}
                       onAssignHost={onAssignHost}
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
                       onToggleVideoAll={onToggleVideoAll}
                       onToggleScreenShareAll={onToggleScreenShareAll}
                       roomSettings={roomSettings}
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
                   disabled={!isHost && !mediaPermissions.audio}
                     onClick={() => localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled)}>
                {localParticipant.isMicrophoneEnabled ? <FaMicrophone/> : <FaMicrophoneSlash/>}
             </button>
             <button className={`fab ${!localParticipant.isCameraEnabled?'off':''}`}
                   disabled={!isHost && !mediaPermissions.video}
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
             <div className={`nav-item text-success ${!isHost && !mediaPermissions.screenShare ? 'disabled' : ''}`} onClick={() => (!isHost && !mediaPermissions.screenShare) ? null : localParticipant.setScreenShareEnabled(!localParticipant.isScreenShareEnabled)}>
                <FaDesktop /><span>Share</span>
             </div>
             <div
               className={`nav-item ${!isHost ? "disabled" : ""}`}
               onClick={() => isHost && setActiveSidebar('host')}
               aria-disabled={!isHost}
             >
                <FaEllipsisH /><span>More</span>
                {isHost && waitingParticipants.length > 0 && <span className="nav-dot"/>}
             </div>
          </div>

          {/* Mobile Sheet (Drawer) */}
          {activeSidebar && (activeSidebar !== 'host' || isHost) && (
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
                            onToggleScreenShare={onToggleParticipantScreenShare}
                            onAssignHost={onAssignHost}
                          />
                      )}
                      {activeSidebar === 'host' && isHost && <HostControlPanel waitingParticipants={waitingParticipants} onAdmitGuest={onAdmitGuest} onRejectGuest={onRejectGuest} chatEnabled={chatEnabled} onToggleChat={onToggleChat} onEndMeeting={onEndMeeting} meetingId={meetingId} socket={socket} onMuteAll={onMuteAll} onStopVideoAll={onStopVideoAll} onToggleVideoAll={onToggleVideoAll} onToggleScreenShareAll={onToggleScreenShareAll} roomSettings={roomSettings} onRefreshWaitingList={onRefreshWaitingList} isMobile={true}/>}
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
