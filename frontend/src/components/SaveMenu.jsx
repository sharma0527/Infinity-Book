import React, { useState, useEffect, useRef } from 'react';
import { Save, DownloadCloud, FileText, X } from 'lucide-react';

export default function SaveMenu({ pages, current }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const handleDownload = (type) => {
    let dataToSave;
    let filename = 'Infinity_Notebook_Backup.json';

    if (type === 'all') {
      dataToSave = pages;
    } else if (type === 'current') {
      dataToSave = [pages[current]];
      filename = `Infinity_Page_${current + 1}.json`;
    }

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dataToSave));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute('href', dataStr);
    dlAnchorElem.setAttribute('download', filename);
    document.body.appendChild(dlAnchorElem);
    dlAnchorElem.click();
    dlAnchorElem.remove();
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', zIndex: 200 }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isMobile ? '0' : '8px',
          height: '36px',
          padding: isMobile ? '0 10px' : '0 14px',
          background: 'var(--bg-raised)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: '500',
          cursor: 'pointer',
          transition: 'background-color 150ms var(--ease-out), border-color 150ms var(--ease-out)'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2f2c28'; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-raised)'; }}
        title="Export notebook"
      >
        <Save size={16} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} />
        {!isMobile && <span>Export</span>}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            padding: '12px',
            borderRadius: '12px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
            width: '224px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px 6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '500' }}>
              Export as JSON
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '4px'
              }}
              aria-label="Close export menu"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleDownload('all')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              height: '36px',
              padding: '0 10px',
              background: 'transparent',
              border: '1px solid transparent',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '500',
              color: 'var(--text-primary)',
              fontSize: '13px',
              textAlign: 'left',
              transition: 'background-color 150ms var(--ease-out)'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-raised)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <DownloadCloud size={16} strokeWidth={1.5} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
            <span>Entire notebook</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload('current')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              height: '36px',
              padding: '0 10px',
              background: 'transparent',
              border: '1px solid transparent',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '500',
              color: 'var(--text-primary)',
              fontSize: '13px',
              textAlign: 'left',
              transition: 'background-color 150ms var(--ease-out)'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-raised)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <FileText size={16} strokeWidth={1.5} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
            <span>Current page ({current + 1})</span>
          </button>
        </div>
      )}
    </div>
  );
}
