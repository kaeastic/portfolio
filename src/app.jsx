// src/app.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";
import ChordScaleVisualizer from "./components/ChordScaleVisualizer.jsx";

function App() {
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
            <div className="gc-title">CHORD &amp; SCALE VISUALIZER</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <ChordScaleVisualizer />
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
