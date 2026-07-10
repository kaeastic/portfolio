// src/experience.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function ExperiencePage() {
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
            <div className="gc-title">EXPERIENCE</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-screen">
          <div className="gc-jobs">
          <div className="gc-job">
              <div className="title">Software Engineer P10 — Adobe (Lehi, UT)</div>
              <div className="meta">Feburary 2025 - Current</div>
              <ul>
                <li>Full Stack Engineer on the Workfront Reporting Team.</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Software Engineer Intern — Adobe (Lehi, UT)</div>
              <div className="meta">Summer 2025</div>
              <ul>
                <li>Analyzed multi-account usage via Python, SQL, FastAPI, Snowflake.</li>
                <li>Built a SQL script to analyze customer behavior/interaction with the service.</li>
                <li>Helped PMs identify features to prioritize/deprecate and optimize performance/cost through data visualization tools.</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Software Engineer Intern — Lone Peak Precision (Bozeman, MT)</div>
              <div className="meta">Summer 2024</div>
              <ul>
                <li>Created a front-end eccomerce site; containerized with Docker.</li>
                <li>Deployed on AWS ECS/ECR for scalable releases.</li>
                <li>Worked with 3D modeling and back-end calculations of step files.</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Website Developer — Silver Creek Apartments (Bozeman, MT)</div>
              <div className="meta">Summer 2024</div>
              <ul>
                <li>Created a website for Silver Creek Apartments, targeting prospective apartment buyers.</li>
                <li>Enabled users to view building details, explore floor plans, and contact the building for tours or more information.</li>
                <li>Focused on designing a user-friendly interface to enhance the browsing experience for potential tenants.</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Barista — Zocalo (Bozeman, MT)</div>
              <div className="meta">May 2024 – May 2025</div>
              <ul>
                <li>Espresso & food prep, customer service, open/close operations.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <ExperiencePage />
  </React.StrictMode>
);

