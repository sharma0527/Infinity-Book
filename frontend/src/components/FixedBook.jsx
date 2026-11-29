import React, { useState, useEffect } from 'react';

export default function FixedBook() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) return null;

  return (
    <div style={styles.bookContainer}>
      <div style={styles.leftCover}></div>
      <div style={styles.spine}></div>
      <div style={styles.rightCover}>
        <div style={styles.pagesStack}></div>
      </div>
    </div>
  );
}

const styles = {
  bookContainer: {
    position: 'absolute',
    top: '16px',
    left: '50%',
    transform: 'translateX(-50%) perspective(1200px) rotateX(15deg)',
    display: 'flex',
    justifyContent: 'center',
    width: '1000px',
    height: 'min(590px, calc(100% - 156px))',
    zIndex: 0,
    pointerEvents: 'none'
  },
  leftCover: {
    width: '490px',
    height: '100%',
    background: 'linear-gradient(to right, #23201c, #1a1815)',
    borderRadius: '10px 0 0 10px',
    border: '1px solid rgba(239, 233, 222, 0.08)',
    borderRight: 'none',
    boxShadow: '-12px 18px 36px rgba(0, 0, 0, 0.5)'
  },
  spine: {
    width: '40px',
    height: '100%',
    background: 'linear-gradient(to right, #171512, #0e0d0b, #171512)',
    borderTop: '1px solid rgba(239, 233, 222, 0.06)',
    borderBottom: '1px solid rgba(239, 233, 222, 0.06)',
    borderRadius: '2px'
  },
  rightCover: {
    width: '490px',
    height: '100%',
    background: 'linear-gradient(to left, #23201c, #1a1815)',
    borderRadius: '0 10px 10px 0',
    border: '1px solid rgba(239, 233, 222, 0.08)',
    borderLeft: 'none',
    position: 'relative',
    boxShadow: '12px 18px 36px rgba(0, 0, 0, 0.5)'
  },
  pagesStack: {
    position: 'absolute',
    top: '4px',
    bottom: '4px',
    left: '0',
    right: '4px',
    background: '#e7e1d4',
    borderRadius: '0 6px 6px 0',
    boxShadow: 'inset -6px 0 12px rgba(0, 0, 0, 0.08)'
  }
};
