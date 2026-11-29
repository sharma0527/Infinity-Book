import React, { useState, useEffect, useRef as useRefCB } from "react";
import { Type, PenTool, Edit2, Highlighter, Mic, ImagePlus, Home, SlidersHorizontal, Minimize2 } from 'lucide-react';
import Dock from './Dock';
import { motion as Motion } from 'motion/react';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";

const FONTS = [
  'Caveat', 'Dancing Script', 'Indie Flower', 
  'Shadows Into Light', 'Pacifico', 'Amatic SC', 
  'Satisfy', 'Permanent Marker', 'Kalam', 
  'Courgette', 'Just Another Hand', 'Patrick Hand'
];

const PEN_COLORS = ['#000000', '#1F51FF', '#FF3131', '#00BF63', '#9D4EDD', '#FF914D', '#FF66C4'];
const HIGHLIGHTER_COLORS = ['#FFEA00', '#FF3131', '#000000'];

export default function ChatBar({ 
  addText,
  addImage,
  mode, setMode, 
  activeTool, setActiveTool, 
  activeColor, setActiveColor,
  activeFont, setActiveFont
}) {

  const [showFontMenu, setShowFontMenu] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isMinimized, setIsMinimized] = useState(false);
  const fileInputRef = useRefCB(null);

  const getToolIcon = () => {
    switch (activeTool) {
      case 'pencil':
        return <Edit2 size={24} style={{ color: activeColor }} />;
      case 'highlighter':
        return <Highlighter size={24} style={{ color: activeColor }} />;
      default:
        return <PenTool size={24} style={{ color: activeColor }} />;
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const insertImageFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    
    try {
      const storageRef = ref(storage, `notebook-images/${Date.now()}-${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      if (addImage) addImage(url, file.name);
    } catch (err) {
      console.error("Error uploading image to Firebase Storage:", err);
      // Fallback to local DataURL if Firebase fails
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (addImage) addImage(ev.target.result, file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) insertImageFile(file);
    e.target.value = '';
  };

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;



  const handleToolSelect = (tool, e) => {
    e.preventDefault();
    if (mode === 'TEXT') {
        setShowFontMenu(true);
    }
    
    setActiveTool(tool);
    if (tool === 'pencil') setActiveColor('#4a4a5a');
    else if (tool === 'highlighter') setActiveColor('#FFEA00');
    else {
        if (activeColor === '#4a4a5a' || activeColor === '#FFEA00') setActiveColor('#000000');
    }
  };

  const handleFontSelect = (font, e) => {
    e.preventDefault();
    setActiveFont(font);
    setShowFontMenu(false);
  };

  const handleModeChange = (newMode, e) => {
    e.preventDefault();
    setMode(newMode);
    if (newMode === 'TEXT') {
      setShowFontMenu(true);
      if (activeTool === 'highlighter') {
         setActiveTool('pen'); 
         setActiveColor('#000000');
      }
    } else {
      setShowFontMenu(false);
    }
  };

  const handleColorSelect = (c, e) => {
    e.preventDefault();
    setActiveColor(c);
  }

  const toggleVoice = () => {
    if (!SpeechRec) {
      alert("Voice typing is not supported in this browser. Try Chrome or Edge!");
      return;
    }
    
    if (isListening) {
      setIsListening(false);
    } else {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      
      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      
      rec.onresult = (e) => {
         const text = e.results[0][0].transcript;
         if (text.trim()) {
           addText(text);
         }
      };
      
      rec.start();
    }
  };

  let colorsToShow = [];
  if (activeTool === 'pen') colorsToShow = PEN_COLORS;
  if (activeTool === 'highlighter') colorsToShow = HIGHLIGHTER_COLORS;

  return (
    <Motion.div 
      drag
      dragMomentum={false}
      layout
      style={{
        position: "absolute",
        bottom: isMinimized ? (isMobile ? "20px" : "24px") : (isMobile ? "12px" : "20px"),
        left: "50%",
        x: "-50%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: isMinimized ? "0" : (isMobile ? "6px" : "8px"),
        zIndex: 1000,
        width: isMinimized ? "56px" : (isMobile ? "94vw" : "auto"),
        height: isMinimized ? "56px" : "auto",
        borderRadius: isMinimized ? "50%" : "16px",
        background: isMinimized ? "var(--bg-card)" : "transparent",
        border: isMinimized ? "1px solid var(--border-strong)" : "none",
        boxShadow: isMinimized
          ? "0 12px 28px rgba(0, 0, 0, 0.45)"
          : "none",
        boxSizing: "border-box",
        cursor: "grab",
        justifyContent: isMinimized ? "center" : "flex-start",
        overflow: isMinimized ? "hidden" : "visible",
        padding: 0
      }}
    >
      {isMinimized ? (
        <div 
          onClick={() => setIsMinimized(false)}
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
            cursor: "pointer"
          }}
          title="Expand drawing tools"
        >
          <div style={{
            color: "var(--text-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>
            {getToolIcon()}
          </div>

          <div style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: activeColor,
            border: "1px solid var(--bg-card)"
          }} />
        </div>
      ) : (
        <>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            padding: "0 12px",
            boxSizing: "border-box",
            marginBottom: "-2px"
          }}>
            <div style={{ width: "24px" }} />
            <div style={{
              width: "36px",
              height: "4px",
              background: "var(--border-strong)",
              borderRadius: "4px",
              cursor: "grab"
            }} />
            <button 
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsMinimized(true);
              }}
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-strong)",
                color: "var(--text-secondary)",
                borderRadius: "6px",
                width: "24px",
                height: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: 0
              }}
              title="Minimize toolbar"
            >
              <Minimize2 size={12} strokeWidth={1.5} />
            </button>
          </div>

          {showFontMenu && mode === 'TEXT' && (
            <div style={{
              background: "var(--bg-card)",
              padding: isMobile ? "12px" : "16px",
              borderRadius: "12px",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.45)",
              width: isMobile ? "92vw" : "460px",
              border: "1px solid var(--border-strong)",
              marginBottom: "4px"
            }}>
              <span style={{
                fontSize: "12px",
                color: "var(--text-secondary)",
                fontWeight: "500"
              }}>
                Handwriting face
              </span>
              <div style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(3, 1fr)",
                gap: "8px",
                marginTop: "8px",
                maxHeight: "150px",
                overflowY: "auto",
                paddingRight: "4px"
              }}>
                {FONTS.map(f => (
                  <button 
                    type="button"
                    key={f}
                    onMouseDown={(e) => handleFontSelect(f, e)}
                    style={{
                      padding: "8px 6px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontSize: isMobile ? "14px" : "15px",
                      fontFamily: `"${f}", cursive`,
                      color: activeFont === f ? "var(--text-primary)" : "var(--text-secondary)",
                      background: activeFont === f ? "var(--bg-raised)" : "transparent",
                      border: activeFont === f ? "1px solid var(--accent)" : "1px solid var(--border-hairline)"
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SubBar (Tools & Colors) */}
          <div style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: isMobile ? "8px" : "12px",
            background: "var(--bg-card)",
            borderRadius: "12px",
            padding: isMobile ? "6px 10px" : "6px 12px",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.4)",
            border: "1px solid var(--border-strong)",
            width: "100%",
            boxSizing: "border-box"
          }}>
            <div style={{ display: "flex", gap: "4px" }}>
              <button 
                type="button"
                onMouseDown={(e) => handleToolSelect('pen', e)} 
                style={{
                  height: "32px",
                  padding: isMobile ? "0 8px" : "0 10px",
                  borderRadius: "8px",
                  border: activeTool === 'pen' ? "1px solid var(--border-strong)" : "1px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: activeTool === 'pen' ? "var(--text-primary)" : "var(--text-secondary)",
                  background: activeTool === 'pen' ? "var(--bg-raised)" : "transparent"
                }}
                title={mode === 'TEXT' ? "Pen text" : "Pen"}
              >
                <PenTool size={16} strokeWidth={1.5} />
                {mode === 'TEXT' && <span style={{ fontSize: "12px", fontWeight: "500" }}>Pen</span>}
              </button>
              
              <button 
                type="button"
                onMouseDown={(e) => handleToolSelect('pencil', e)} 
                style={{
                  height: "32px",
                  padding: isMobile ? "0 8px" : "0 10px",
                  borderRadius: "8px",
                  border: activeTool === 'pencil' ? "1px solid var(--border-strong)" : "1px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: activeTool === 'pencil' ? "var(--text-primary)" : "var(--text-secondary)",
                  background: activeTool === 'pencil' ? "var(--bg-raised)" : "transparent"
                }}
                title={mode === 'TEXT' ? "Graphite text" : "Pencil"}
              >
                <Edit2 size={16} strokeWidth={1.5} />
                {mode === 'TEXT' && <span style={{ fontSize: "12px", fontWeight: "500" }}>Pencil</span>}
              </button>

              {mode === 'PEN' && (
                <button 
                  type="button"
                  onMouseDown={(e) => handleToolSelect('highlighter', e)} 
                  style={{
                    height: "32px",
                    padding: isMobile ? "0 8px" : "0 10px",
                    borderRadius: "8px",
                    border: activeTool === 'highlighter' ? "1px solid var(--border-strong)" : "1px solid transparent",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: activeTool === 'highlighter' ? "var(--text-primary)" : "var(--text-secondary)",
                    background: activeTool === 'highlighter' ? "var(--bg-raised)" : "transparent"
                  }}
                  title="Highlighter"
                >
                  <Highlighter size={16} strokeWidth={1.5} />
                </button>
              )}
            </div>
            
            {colorsToShow.length > 0 && <div style={{ width: "1px", height: "18px", background: "var(--border-hairline)" }} />}
            
            {colorsToShow.length > 0 && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center" }}>
                {colorsToShow.map(c => (
                  <button
                    type="button"
                    key={c}
                    onMouseDown={(e) => handleColorSelect(c, e)}
                    style={{
                      width: "20px",
                      height: "20px",
                      borderRadius: "50%",
                      cursor: "pointer",
                      backgroundColor: c,
                      border: activeColor === c ? "2px solid var(--text-primary)" : "1px solid rgba(255,255,255,0.2)",
                      padding: 0
                    }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Mode Selector */}
          <div style={{
            display: "flex",
            gap: "4px",
            background: "var(--bg-card)",
            borderRadius: "10px",
            padding: "4px",
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
            border: "1px solid var(--border-strong)",
            width: isMobile ? "100%" : "auto",
            justifyContent: "center",
            boxSizing: "border-box"
          }}>
            <button 
              type="button"
              onMouseDown={(e) => handleModeChange('TEXT', e)}
              style={{
                flex: isMobile ? 1 : 'none',
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                height: "32px",
                padding: isMobile ? "0 12px" : "0 16px",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                transition: "background-color 150ms var(--ease-out), color 150ms var(--ease-out)",
                fontWeight: "500",
                fontSize: "13px",
                background: mode === 'TEXT' ? "var(--accent)" : "transparent",
                color: mode === 'TEXT' ? "#12110f" : "var(--text-secondary)"
              }}
            >
              <Type size={16} strokeWidth={1.5} />
              <span>Text</span>
            </button>
            <button 
              type="button"
              onMouseDown={(e) => handleModeChange('PEN', e)}
              style={{
                flex: isMobile ? 1 : 'none',
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                height: "32px",
                padding: isMobile ? "0 12px" : "0 16px",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                transition: "background-color 150ms var(--ease-out), color 150ms var(--ease-out)",
                fontWeight: "500",
                fontSize: "13px",
                background: mode === 'PEN' ? "var(--accent)" : "transparent",
                color: mode === 'PEN' ? "#12110f" : "var(--text-secondary)"
              }}
            >
              <PenTool size={16} strokeWidth={1.5} />
              <span>Draw</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* Dock */}
          <div style={{ width: "100%", overflowX: "auto", display: "flex", justifyContent: "center" }}>
            <Dock 
              items={[
                { icon: <Home size={18} strokeWidth={1.5} color="var(--text-primary)" />, label: 'Home', onClick: () => window.location.href = '/' },
                { icon: <ImagePlus size={18} strokeWidth={1.5} color="var(--text-primary)" />, label: 'Image', onClick: () => fileInputRef.current?.click() },
                { icon: <Mic size={18} strokeWidth={1.5} color={isListening ? 'var(--negative)' : 'var(--text-primary)'} />, label: isListening ? 'Listening' : 'Dictation', onClick: toggleVoice },
                { icon: <SlidersHorizontal size={18} strokeWidth={1.5} color="var(--text-primary)" />, label: 'Fonts', onClick: () => { setMode('TEXT'); setShowFontMenu(v => !v); } },
              ]}
              panelHeight={isMobile ? 52 : 60}
              baseItemSize={isMobile ? 38 : 44}
              magnification={isMobile ? 48 : 56}
            />
          </div>
        </>
      )}
    </Motion.div>
  );
}
