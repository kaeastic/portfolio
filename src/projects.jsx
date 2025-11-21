// src/projects.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function ProjectsPage() {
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
            <div className="gc-title">PROJECTS</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-screen">
          <div className="gc-jobs">
            <div className="gc-job">
              <div className="title">Silver Creek Website</div>
              <div className="meta"><a href="https://silvercreekbzn.com/" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>silvercreekbzn.com</a></div>
              <ul>
                <li>Designed and developed a modern, responsive website for Silver Creek, a Bozeman rental property.</li>
                <li>Focused on clean UI, intuitive navigation, and mobile-friendly layouts.</li>
                <li>Implemented fast load times and polished visuals on a one page website to enhance customer experience.</li>
              </ul>
              <div style={{ marginTop: "12px", textAlign: "center" }}>
                <a href="/silvercreek.html" className="pixel-button">Learn More</a>
              </div>
            </div>

            <div className="gc-job">
              <div className="title">In Real Life Hobby Matching App</div>
              <div className="meta">UX Course Design Project</div>
              <ul>
                <li>For my UX Design course, I created IRL, a hobby-matching app designed to help people meet others who share similar interests.</li>
                <li>Applied usability heuristics and UX laws.</li>
                <li>Conducted research through user interviews, surveys, personas, and empathy maps.</li>
                <li>Designed a high-fidelity prototype using Adobe XD.</li>
              </ul>
              <div style={{ marginTop: "12px", textAlign: "center" }}>
                <a href="/InRealLife.html" className="pixel-button">Learn More</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <ProjectsPage />
  </React.StrictMode>
);

