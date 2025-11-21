// src/about.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function AboutPage() {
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
            <div className="gc-title">ABOUT</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-screen">
          <div className="gc-jobs">
            <div className="gc-job">
              <div className="title">Hi, I'm Kaeleigh Wren</div>
              <div className="meta">CS Senior · Montana State University · Graduating December 2025</div>
              <p>
                Hi, I'm Kaeleigh. I didn't start in computer science I actually began in nursing at Montana Tech and worked as a phlebotomist at St. James during the early pandemic. Somewhere between chaotic shifts and EPIC charts, I realized how much good software can simplify people's lives, and that's what pushed me to pivot into CS and attend Montana State University.
              </p>

              <p>
                Since making that switch, I've gotten to build some pretty cool things: at Adobe, I developed internal data tools using Python, SQL, FastAPI, and Snowflake; at Lone Peak Precision, I built and deployed a Django application using Docker and AWS ECS/ECR; and on my own, I created the Silvercreek Apartments site a clean, responsive one-pager with floor plans, building details, and a contact form for scheduling tours.
              </p>

              <p>
                When I'm not coding, I'm usually exploring the outdoors, working on IRL (my hobby-matching app), or making music in Ableton. I love learning new tools, taking on projects that challenge me, and turning ideas into real products people can use.
              </p>
            </div>

            <div className="gc-job">
              <div className="title">What I'm Looking For</div>
              <ul>
                <li>Full-time Software Engineering role (full-stack) working across backend, web UX, data, and deployment.</li>
                <li>Experience designing and scaling data-driven systems and user-focused applications.</li>
                <li>Opportunities to build creative tools at the intersection of music, audio, and technology.</li>
                <li>A collaborative team where I can combine my computer science skills with my passion for Ableton Live, sound design, and music production.</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Skills</div>
              <ul>
                <li><strong>Languages:</strong> Python, C++, Java, JavaScript, HTML, CSS, SQL</li>
                <li><strong>Frameworks & Libraries:</strong> Django, Tailwind, Unity</li>
                <li><strong>Cloud & Deployment:</strong> AWS (ECS, ECR, EC2), Vercel, Docker, cPanel, GoDaddy</li>
                <li><strong>Data & Visualization:</strong> Snowflake, DBeaver, Power BI</li>
                <li><strong>Tools & Workflow:</strong> GitHub, Linux, CI/CD pipelines, Agile development</li>
                <li><strong>Creative & Audio:</strong> Ableton Live, Sound Design, Reading and working through The Audio Programming Book, Web Audio API</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="title">Things I Love</div>
              <ul>
                <li>Producing original music in Ableton Live the background track on this site was produced by me.</li>
                <li>Exploring the outdoors through hiking and snowboarding.</li>
                <li>Designing retro-inspired user interfaces (special love for the GameCube aesthetic).</li>
              </ul>
            </div>

            <div className="gc-job">
              <div className="photo-grid">
                <img src="/images/adobe.jpg" alt="Kaeleigh at Adobe" />
              </div>
            </div>
            <div className="gc-job">
              <div className="photo-grid">
                <img src="/images/Climbing.jpg" alt="Kaeleigh Climbing" />
              </div>
            </div>
            <div className="gc-job">
              <div className="photo-grid">
                <img src="/images/mac.jpg" alt="mac" />
              </div>
            </div>
            <div className="gc-job">
              <div className="photo-grid">
                <img src="/images/camping.jpg" alt="camping" />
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
    <AboutPage />
  </React.StrictMode>
);

