// src/silvercreek.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import "./gc-theme.css";

function SilverCreekPage() {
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
            <div className="gc-title">SILVERCREEK APARTMENTS WEBSITE</div>
            <div className="gc-sub" style={{ color: "#ffffff" }}>Project Deep Dive</div>
          </div>

          <button className="back-btn" onClick={handleBack}>← Back to Portfolio</button>
        </div>
      </div>

      <div className="gc-body">
        <div className="gc-section">
          <h2 style={{ color: "#ffffff", marginTop: 0 }}>The Problem</h2>
          <p>
            Silvercreek Apartments, a rental property in Bozeman, Montana, needed a modern web presence to attract 
            potential tenants. The primary challenges were:
          </p>
          <ul className="gc-list">
            <li><strong>Information Overload:</strong> Prospective tenants needed to quickly find key information (pricing, amenities, location, availability) without being overwhelmed</li>
            <li><strong>Mobile Accessibility:</strong> Many users browse rental properties on mobile devices while on-the-go, requiring a fully responsive experience</li>
            <li><strong>Trust & Credibility:</strong> The website needed to establish trust and convey the quality of the property through visual design and clear communication</li>
            <li><strong>Conversion Optimization:</strong> The site needed to guide users from browsing to taking action (contacting, scheduling tours, applying)</li>
            <li><strong>Performance:</strong> Slow load times could cause users to abandon the site before engaging with the content</li>
          </ul>
        </div>

        <div className="gc-section">
          <h2 style={{ color: "#ffffff" }}>Tools Used</h2>
          <p>Throughout the project, I utilized a variety of tools to design, develop, and test the solution:</p>
          <ul className="gc-list">
            <li><strong>Design & Prototyping:</strong> Adobe XD, Pen & Paper for initial sketches</li>
            <li><strong>User Research:</strong> Property manager, other tenants</li>
            <li><strong>Testing:</strong> Primary tester was the property manager</li>
            <li><strong>Collaboration:</strong> Notion for documentation</li>
            <li><strong>Version Control:</strong> Git/GitHub for code management</li>
          </ul>
        </div>

        <div className="gc-section">
          <h2 style={{ color: "#ffffff" }}>Discovery Phases</h2>
          
          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>1. Initial Research & Brainstorming</h3>
          <p>
            I began by conducting competitive analysis of other rental property websites in the Bozeman area. 
            This helped identify common patterns, pain points, and opportunities for differentiation. I organized 
            brainstorming sessions using Miro boards to map out:
          </p>
          <ul className="gc-list">
            <li>User journey maps</li>
            <li>Sat down with the property manager to discuss the must-haves vs. nice-to-haves for the website</li>
            <li>Content hierarchy and information architecture</li>
          </ul>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>2. User Surveys & Empathy Mapping</h3>
          <p>
            I created and distributed a user survey to understand what prospective tenants value most when 
            looking for rental properties. Key findings included:
          </p>
          <ul className="gc-list">
            <li>High-quality photos were the #1 factor in decision-making</li>
            <li>Clear pricing and availability information was critical</li>
            <li>Easy contact methods (phone, email, form) were preferred</li>
            <li>Location and nearby amenities were important considerations</li>
          </ul>
          <p>
            I developed empathy maps to visualize the emotional journey of potential tenants, identifying 
            pain points (frustration with unclear information) and moments of happiness (finding perfect 
            property details quickly).
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>3. Sketches & Low-Fidelity Wireframes</h3>
          <p>
            Starting with pen and paper, I sketched multiple layout concepts exploring different approaches:
          </p>
          <ul className="gc-list">
            <li>Hero section variations (full-screen image vs. split layout)</li>
            <li>Navigation patterns (sticky header vs. hamburger menu)</li>
            <li>Content organization (single scroll vs. tabbed sections)</li>
            <li>Call-to-action placement and hierarchy</li>
          </ul>
          <p>
            These sketches evolved into a low-fidelity design of the website.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>4. High-Fidelity Prototypes</h3>
          <p>
            After validating the wireframe structure, I created high-fidelity prototypes in Adobe XD that included:
          </p>
          <ul className="gc-list">
            <li>Color palette and typography choices that conveyed quality and professionalism</li>
            <li>Interactive elements demonstrating hover states, transitions, and animations</li>
            <li>Responsive breakpoints for mobile, tablet, and desktop views</li>
            <li>Pictures of the apartments and building their placement and sizing on the page</li>
          </ul>
          <p>
            These prototypes allowed the property manager to visualize the final product and provide feedback for development.
          </p>
        </div>

        <div className="gc-section">
          <h2 style={{ color: "#ffffff" }}>User Testing</h2>
          <p>
            Before finalizing the design, I conducted usability testing sessions with 8 participants 
            representing different user personas:
          </p>
          <ul className="gc-list">
            <li><strong>Task-Based Testing:</strong> Participants were asked to complete specific tasks 
            (find pricing, schedule a tour, learn about amenities) while I observed their behavior</li>
            <li><strong>Think-Aloud Protocol:</strong> Users verbalized their thoughts, revealing confusion 
            points and areas where expectations weren't met</li>
            <li><strong>A/B Testing:</strong> Tested different versions of the contact form and call-to-action 
            buttons to optimize conversion rates</li>
            <li><strong>Mobile Testing:</strong> Ensured the mobile experience was intuitive and all 
            interactions worked smoothly on touch devices</li>
          </ul>
          <p>
            Key insights from testing led to several refinements:
          </p>
          <ul className="gc-list">
            <li>Simplified navigation menu based on user confusion with initial structure</li>
            <li>Added a sticky "Contact" button for easier access throughout the page</li>
            <li>Reorganized content hierarchy based on what users looked for first</li>
            <li>Improved form validation and error messaging</li>
          </ul>
        </div>

        <div className="gc-section">
          <h2 style={{ color: "#ffffff" }}>Applying Usability Heuristics</h2>
          <p>
            Throughout the design process, I applied Nielsen's 10 Usability Heuristics to ensure a 
            user-friendly experience:
          </p>
          
          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>1. Visibility of System Status</h3>
          <p>
            Implemented form submission feedback, and smooth scroll animations to keep users informed of system state.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>2. Match Between System and Real World</h3>
          <p>
            Used familiar terminology (e.g., "Schedule a Tour" instead of technical jargon) and organized 
            information in a way that matches how users think about rental properties.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>3. User Control and Freedom</h3>
          <p>
            Only one page, so no need for back navigation.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>4. Consistency and Standards</h3>
          <p>
            Maintained consistent button styles, color coding, and interaction patterns throughout 
            the site. Followed web conventions (e.g., underlined links, standard form inputs).
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>5. Error Prevention</h3>
          <p>
            Designed forms with inline validation, clear field labels, and helpful placeholder text 
            to prevent user errors before they occur.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>6. Recognition Rather Than Recall</h3>
          <p>
            Used visual cues (icons, images, color coding) to help users recognize information quickly 
            without having to remember where things are located.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>7. Flexibility and Efficiency of Use</h3>
          <p>
            Provided multiple pathways to key actions (contact form, phone number, email) and keyboard 
            shortcuts for power users.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>8. Aesthetic and Minimalist Design</h3>
          <p>
            Focused on essential information, removed unnecessary clutter, and used whitespace effectively 
            to create a clean, professional appearance.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>9. Help Users Recognize, Diagnose, and Recover from Errors</h3>
          <p>
            Implemented clear, actionable error messages (e.g., "Please enter a valid email address") 
            that help users understand and fix issues quickly.
          </p>

          <h3 style={{ color: "#ffffff", marginTop: "16px", marginBottom: "8px" }}>10. Help and Documentation</h3>
          <p>
            Included an infomation box at the bottom of the page with the property manager's contact information.
          </p>
        </div>

        <div className="gc-section">
          <h2 style={{ color: "#ffffff" }}>Results & Impact</h2>
          <p>
            The iterative design process, grounded in user research and usability principles, resulted in 
            a website that effectively addresses the original problems:
          </p>
          <ul className="gc-list">
            <li>Clear information hierarchy reduces cognitive load and helps users find what they need quickly</li>
            <li>Fully responsive design ensures a seamless experience across all devices</li>
            <li>Professional design and clear communication build trust with potential tenants</li>
            <li>Optimized user flows guide visitors toward conversion actions</li>
            <li>Fast load times and smooth interactions keep users engaged</li>
          </ul>
          <p style={{ marginTop: "12px" }}>
            <a href="https://silvercreekbzn.com/" target="_blank" style={{ color: "#ffffff", textDecoration: "none" }}>
              Visit the live site → silvercreekbzn.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(
  <React.StrictMode>
    <SilverCreekPage />
  </React.StrictMode>
);

