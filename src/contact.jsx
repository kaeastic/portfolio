// src/contact.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function ContactPage() {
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
            <div className="gc-title">CONTACT</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-screen">
          <div className="gc-jobs">
            <div className="gc-job">
              <div className="title">Phone</div>
              <div className="meta">+1 (406) 220-4025</div>
            </div>

            <div className="gc-job">
              <div className="title">Email</div>
              <div className="meta">kae.m.wren@gmail.com</div>
            </div>

            <div className="gc-job">
              <div className="title">LinkedIn</div>
              <div className="meta"><a href="https://www.linkedin.com/in/kaeleigh-wren-173b80250/" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>linkedin.com/in/kaeleigh-wren</a></div>
            </div>

            <div className="gc-job">
              <div className="title">GitHub</div>
              <div className="meta"><a href="https://github.com/kaeastic" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>github.com/kaeastic</a></div>
            </div>

            <div className="gc-job">
              <div className="title">SoundCloud</div>
              <div className="meta"><a href="https://soundcloud.com/kaeastic" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>soundcloud.com/kaeastic</a></div>
            </div>

            <div className="gc-job">
              <div className="title">TikTok</div>
              <div className="meta"><a href="https://www.tiktok.com/@kaeastic" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>@kaeastic</a></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <ContactPage />
  </React.StrictMode>
);

