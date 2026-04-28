import { useRef, useState, useEffect } from "react";
import "./StudentRegister.css";

export default function StudentRegister() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [form, setForm] = useState({ 
    name: "", 
    usn: "", 
    roll: "", 
    branch: "", 
    division: "" 
  });

  // Sync stream to video element
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const openCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1280, height: 720 } 
      });
      setStream(mediaStream);
      setPhoto(null);
    } catch (err) {
      alert("Camera access denied or not found.");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL("image/png");
    setPhoto(imageData);
    
    // Stop the camera tracks to save battery/resource
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async () => {
    const payload = { ...form, photo };

    try {
      const response = await fetch("http://localhost:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (response.ok) {
        alert("Success: " + result.message);
      } else {
        alert("Error: " + result.error);
      }
    } catch (error) {
      console.error("Connection failed:", error);
      alert("Could not connect to the server.");
    }
  };

  return (
    <div className="register-page">
      <div className="glass-card">
        <header className="form-header">
          <h1>Student Registration</h1>
          <p>Fill in the details and capture a profile photo</p>
        </header>

        <div className="main-content">
          {/* Form Section */}
          <section className="form-section">
            <div className="input-group">
              <label>Full Name</label>
              <input name="name" placeholder="John Doe" onChange={handleChange} />
            </div>
            
            <div className="input-row">
              <div className="input-group">
                <label>USN</label>
                <input name="usn" placeholder="1XX20XX000" onChange={handleChange} />
              </div>
              <div className="input-group">
                <label>Roll No</label>
                <input name="roll" placeholder="001" onChange={handleChange} />
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label>Branch</label>
                <input name="branch" placeholder="CSE" onChange={handleChange} />
              </div>
              <div className="input-group">
                <label>Division</label>
                <input name="division" placeholder="A" onChange={handleChange} />
              </div>
            </div>

            <button 
              className={`primary-btn submit-btn ${!photo ? "btn-disabled" : ""}`}
              onClick={handleRegister}
              disabled={!photo}
            >
              Confirm Registration
            </button>
            {!photo && <small className="error-text">* Photo is required to register</small>}
          </section>

          {/* Camera Section */}
          <section className="photo-section">
            <div className="media-container">
              {!stream && !photo && (
                <div className="placeholder-view">
                  <div className="icon">👤</div>
                  <button className="secondary-btn" onClick={openCamera}>Enable Camera</button>
                </div>
              )}

              {stream && (
                <div className="live-view">
                  <video ref={videoRef} autoPlay playsInline />
                  <button className="capture-btn" onClick={capturePhoto}>Capture</button>
                </div>
              )}

              {photo && (
                <div className="photo-preview">
                  <img src={photo} alt="Student" />
                  <button className="retake-btn" onClick={openCamera}>Retake Photo</button>
                </div>
              )}
            </div>
            <canvas ref={canvasRef} style={{ display: "none" }} />
          </section>
        </div>
      </div>
    </div>
  );
}