// src/InRealLife.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function InRealLifePage() {
  // On load: mute background music
  useEffect(() => {
    localStorage.setItem("muteMusic", "true");
  }, []);

  const handleBack = () => {
    localStorage.setItem("muteMusic", "false"); // unmute
    window.location.href = "index.html";        // go back
  };

  return (
    <div className="panel panel--fullscreen">
      <div className="gc-head">
        <div className="gc-grid" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div className="gc-title">IN REAL LIFE</div>
            <div className="gc-sub" style={{ color: "#ffffff" }}>Project Deep Dive</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-section" style={{ padding: 0, overflow: "hidden" }}>
          <h2 style={{ color: "#ffffff", marginTop: 0, padding: "12px", marginBottom: 0 }}>In Real Life UX Design Course Project</h2>
          <div style={{ 
            width: "100%", 
            height: "calc(100vh - 200px)", 
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "0 0 10px 10px",
            overflow: "hidden"
          }}>
            <iframe
              src="https://new.express.adobe.com/webpage/gKzoByavkjqHX"
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                display: "block"
              }}
              title="In Real Life - Adobe XD Prototype"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <InRealLifePage />
  </React.StrictMode>
);

