import { useEffect, useRef, useState } from "react";
import "./StudentPortal.css";

export default function StudentPortal() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let activeStream = null;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          activeStream = stream;
          videoRef.current.onplay = () => setIsCameraReady(true);
        }
      } catch (err) {
        console.error("Camera error:", err);
      }
    }
    startCamera();
    return () => {
      if (activeStream) activeStream.getTracks().forEach(track => track.stop());
    };
  }, []);

  const takePhoto = (e) => {
    e.preventDefault();
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const context = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    setPhoto(dataUrl);
  };

  const handleAction = async (endpoint) => {
    if (!photo) return alert("Take a photo first!");
    setStatus("Processing...");

    try {
      const response = await fetch(`http://localhost:5000/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          photo: photo, 
          usn: "AUTO", // USN is only strictly needed for registration
          name: "Student" 
        }),
      });

      const result = await response.json();
      if (response.ok) {
        setStatus(`✅ ${result.message || result.status}`);
        alert(result.message || "Success!");
      } else {
        setStatus(`❌ Error: ${result.error}`);
        alert(result.error);
      }
    } catch (error) {
      setStatus("❌ Connection failed");
    }
  };

  return (
    <div className="portal-container">
      <header className="portal-header">
        <h1>🎓 College Attendance System</h1>
      </header>

      <div className="main-layout">
        <div className="camera-section">
          <div className="camera-wrapper">
            <video ref={videoRef} autoPlay playsInline muted className="camera-feed" />
            <div className="camera-overlay">{isCameraReady ? "● LIVE" : "⌛ LOADING..."}</div>
          </div>
          
          <div className="controls">
            <button className="capture-btn" onClick={takePhoto}>📸 Step 1: Capture</button>
          </div>
        </div>

        <canvas ref={canvasRef} style={{ display: "none" }} />

        {photo && (
          <div className="preview-section">
            <h3>Captured Preview</h3>
            <div className="photo-box">
              <img src={photo} alt="Captured" />
              <div className="action-buttons">
  <button className="mark-attendance-btn" onClick={() => handleAction('mark_attendance')}>
    <span className="btn-icon">✔</span> Confirm Attendance
  </button>
  <button className="retake-btn" onClick={() => setPhoto(null)}>
    Retake Photo
  </button>
</div>
            </div>
            {status && <p className="status-msg">{status}</p>}
          </div>
        )}
      </div>
    </div>
  );
}