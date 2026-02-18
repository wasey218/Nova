import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/LandingPage.css";

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-container" data-testid="landing-page">
      <div className="animated-background">
        <div className="glass-shape glass-shape-1"></div>
        <div className="glass-shape glass-shape-2"></div>
        <div className="glass-shape glass-shape-3"></div>
        <div className="glass-shape glass-shape-4"></div>
      </div>
      
      <div className="blue-glow-line"></div>
      <div className="blue-glow-line-2"></div>
      
      <nav className="landing-nav">
        <div className="nav-brand" data-testid="brand-logo">NOVA</div>
        <div className="nav-buttons">
          <button className="nav-btn-contact" data-testid="contact-btn">Contact us</button>
          <button className="nav-btn-try" data-testid="try-now-btn" onClick={() => navigate('/chat')}>Try it now</button>
        </div>
      </nav>

      <div className="landing-content">
        <h1 className="landing-title" data-testid="main-title">
          <span>Talk to Nova -</span>
          <span>Smarter,</span>
          <span>Faster, Better</span>
        </h1>
        
        <button className="cta-button" data-testid="speak-with-nova-btn" onClick={() => navigate('/chat')}>
          Speak with Nova →
        </button>
      </div>
    </div>
  );
};

export default LandingPage;