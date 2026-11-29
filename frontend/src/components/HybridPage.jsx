import React, { useState, useEffect } from 'react';
import EditablePage from './EditablePage';
import DrawingCanvas from './DrawingCanvas';

export default function HybridPage({ html, setHtml, strokes, setStrokes, mode, activeTool, activeColor, activeFont, isViewOnly }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const pageStyle = {
    position: "absolute",
    top: isMobile ? "16px" : "24px",
    left: "50%",
    transform: "translateX(-50%)",
    width: isMobile ? "92vw" : "480px",
    height: isMobile ? "calc(100% - 180px)" : "min(560px, calc(100% - 176px))",
    background: "var(--paper)",
    boxShadow: "0 16px 36px rgba(0, 0, 0, 0.35), inset 0 0 32px rgba(31, 27, 22, 0.04)",
    borderRadius: "8px",
    overflow: "hidden",
    padding: isMobile ? "20px 16px" : "36px",
    boxSizing: "border-box"
  };

  return (
    <div style={pageStyle}>
      <EditablePage 
        html={html} 
        setHtml={setHtml} 
        isActiveMode={mode === 'TEXT' && !isViewOnly} 
        activeFont={activeFont}
        activeTool={activeTool}
        activeColor={activeColor}
      />
      <DrawingCanvas 
        strokes={strokes || []} 
        setStrokes={setStrokes} 
        isActiveMode={mode === 'PEN' && !isViewOnly} 
        activeTool={activeTool}
        activeColor={activeColor}
      />
    </div>
  );
}
