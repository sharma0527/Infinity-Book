import React, { useState, useEffect } from 'react';
import {
  Share2,
  Link as LinkIcon,
  Check,
  UserPlus,
  Users,
  FileText,
  QrCode,
  X,
  Trash2,
  Clock,
  Eye,
  MessageSquare,
  Edit3
} from 'lucide-react';

const getImpureId = () => Date.now() + Math.random();

export default function ShareMenu({ collaborators: liveCollaborators = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [activeTab, setActiveTab] = useState('access');
  const [access, setAccess] = useState('view');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const [expiry, setExpiry] = useState('never');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('view');
  const [invitedCollaborators, setInvitedCollaborators] = useState([]);

  const collaborators = (() => {
    if (liveCollaborators && liveCollaborators.length > 0) {
      const mappedLive = liveCollaborators.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        picture: c.picture,
        role: c.role || (c.email.includes('guest') ? 'view' : 'edit'),
        avatar: c.avatar
      }));
      return [...mappedLive, ...invitedCollaborators];
    }
    return [
      { id: 1, name: 'Sharma', email: 'sharma@gmail.com', role: 'owner', avatar: 'S' },
      { id: 2, name: 'John Doe', email: 'john@gmail.com', role: 'edit', avatar: 'J' },
      ...invitedCollaborators
    ];
  })();

  const [activityLog, setActivityLog] = useState([
    { id: 1, text: 'Sharma created this notebook', time: '10m ago' },
    { id: 2, text: 'John Doe joined on page 1', time: '5m ago' }
  ]);

  const [aiRecap, setAiRecap] = useState('Generate a summary of active editors and recent notebook activity.');
  const [isGeneratingRecap, setIsGeneratingRecap] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getShareUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('access', access);
    return url.toString();
  };

  const handleCopy = () => {
    const url = getShareUrl();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInvite = (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    const name = inviteEmail.split('@')[0];
    const newId = getImpureId();
    const newCollaborator = {
      id: newId,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email: inviteEmail,
      role: inviteRole,
      avatar: name.charAt(0).toUpperCase()
    };

    setInvitedCollaborators([...invitedCollaborators, newCollaborator]);
    const logId = getImpureId();
    setActivityLog([
      { id: logId, text: `Invited ${inviteEmail} as ${inviteRole}`, time: 'Just now' },
      ...activityLog
    ]);
    setInviteEmail('');
  };

  const handleRemoveCollaborator = (id) => {
    const removed = collaborators.find((c) => c.id === id);
    if (!removed || removed.role === 'owner') return;

    setInvitedCollaborators(invitedCollaborators.filter((c) => c.id !== id));
    const logId = getImpureId();
    setActivityLog([
      { id: logId, text: `Revoked access for ${removed.email}`, time: 'Just now' },
      ...activityLog
    ]);
  };

  const generateAIRecap = () => {
    setIsGeneratingRecap(true);
    setAiRecap('Compiling active pages and collaborator notes...');
    setTimeout(() => {
      setAiRecap(
        `Workspace recap\n- Active collaborators: ${collaborators.map((c) => c.name).join(', ')}\n- Sync status: Live Firestore sync enabled\n- Next steps:\n  1. Review shared annotations on the current spread\n  2. Confirm link permissions before distributing\n  3. Export a JSON backup once edits are complete`
      );
      setIsGeneratingRecap(false);
    }, 800);
  };

  return (
    <>
      <style>{`
        .share-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(12, 11, 9, 0.78);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: shareFadeIn 180ms var(--ease-out);
        }

        .share-modal-container {
          background: var(--bg-card);
          border: 1px solid var(--border-strong);
          box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
          border-radius: 16px;
          width: 540px;
          max-width: 100%;
          max-height: 85vh;
          overflow-y: auto;
          color: var(--text-primary);
          position: relative;
          animation: shareScaleIn 220ms var(--ease-out);
        }

        .share-tab-btn {
          background: transparent;
          border: none;
          border-bottom: 2px solid transparent;
          color: var(--text-muted);
          padding: 12px 14px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: color 150ms var(--ease-out), border-color 150ms var(--ease-out);
        }

        .share-tab-btn:hover {
          color: var(--text-primary);
        }

        .share-tab-btn.active {
          color: var(--text-primary);
          border-bottom-color: var(--accent);
        }

        @media (max-width: 767px) {
          .share-modal-overlay {
            align-items: flex-end;
            padding: 0;
          }
          .share-modal-container {
            width: 100%;
            border-radius: 16px 16px 0 0;
            max-height: 92vh;
            animation: shareSlideUp 260ms var(--ease-out);
          }
        }

        @keyframes shareFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes shareScaleIn {
          from { transform: scale(0.97) translateY(8px); opacity: 0; }
          to { transform: scale(1) translateY(0); opacity: 1; }
        }

        @keyframes shareSlideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>

      <div style={{ position: 'relative', zIndex: 200 }}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isMobile ? '0' : '8px',
            height: '36px',
            padding: isMobile ? '0 10px' : '0 16px',
            background: 'var(--accent)',
            color: '#12110f',
            border: 'none',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.2)',
            transition: 'background-color 150ms var(--ease-out)'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--accent-hover)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--accent)'; }}
          title="Share notebook"
        >
          <Share2 size={16} strokeWidth={1.5} />
          {!isMobile && <span>Share</span>}
        </button>
      </div>

      {isOpen && (
        <div className="share-modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="share-modal-container" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 24px 16px',
                borderBottom: '1px solid var(--border-hairline)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    background: 'var(--bg-raised)',
                    border: '1px solid var(--border-strong)',
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Share2 size={16} strokeWidth={1.5} color="var(--accent)" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    Share notebook
                  </h3>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Manage link access and collaborators
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'var(--bg-raised)',
                  border: '1px solid var(--border-hairline)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                aria-label="Close share dialog"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid var(--border-hairline)',
                padding: '0 16px',
                gap: '4px'
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('access')}
                className={`share-tab-btn ${activeTab === 'access' ? 'active' : ''}`}
              >
                <LinkIcon size={15} strokeWidth={1.5} />
                <span>Link access</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`share-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              >
                <Users size={15} strokeWidth={1.5} />
                <span>Collaborators</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`share-tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
              >
                <FileText size={15} strokeWidth={1.5} />
                <span>Recap</span>
              </button>
            </div>

            <div style={{ padding: '20px 24px 24px' }}>
              {activeTab === 'access' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500', display: 'block', marginBottom: '8px' }}>
                      Permission level
                    </span>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '8px'
                      }}
                    >
                      {[
                        { id: 'view', title: 'View only', icon: <Eye size={16} strokeWidth={1.5} />, desc: 'Read pages' },
                        { id: 'comment', title: 'Comment', icon: <MessageSquare size={16} strokeWidth={1.5} />, desc: 'Add feedback' },
                        { id: 'edit', title: 'Can edit', icon: <Edit3 size={16} strokeWidth={1.5} />, desc: 'Write and draw' }
                      ].map((item) => {
                        const isSel = access === item.id;
                        return (
                          <button
                            type="button"
                            key={item.id}
                            onClick={() => setAccess(item.id)}
                            style={{
                              background: isSel ? 'var(--bg-raised)' : 'var(--bg-deepest)',
                              border: isSel ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                              borderRadius: '10px',
                              padding: '12px',
                              cursor: 'pointer',
                              color: 'var(--text-primary)',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-start',
                              textAlign: 'left',
                              gap: '6px',
                              transition: 'border-color 150ms var(--ease-out), background-color 150ms var(--ease-out)'
                            }}
                          >
                            <div style={{ color: isSel ? 'var(--accent)' : 'var(--text-muted)' }}>{item.icon}</div>
                            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)' }}>{item.title}</span>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.3' }}>{item.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500' }}>Share link</span>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        background: 'var(--bg-deepest)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '10px',
                        padding: '4px 4px 4px 12px',
                        alignItems: 'center'
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontSize: '13px',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--text-secondary)'
                        }}
                      >
                        {getShareUrl()}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopy}
                        style={{
                          background: copied ? 'var(--positive)' : 'var(--bg-raised)',
                          border: '1px solid var(--border-hairline)',
                          color: copied ? '#12110f' : 'var(--text-primary)',
                          height: '32px',
                          padding: '0 14px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '500',
                          fontSize: '13px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        {copied ? <Check size={14} strokeWidth={1.5} /> : <LinkIcon size={14} strokeWidth={1.5} />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px solid var(--border-hairline)',
                      paddingTop: '16px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Clock size={16} strokeWidth={1.5} color="var(--text-muted)" />
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Link expiry</span>
                        <select
                          value={expiry}
                          onChange={(e) => setExpiry(e.target.value)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-primary)',
                            fontSize: '13px',
                            fontWeight: '500',
                            cursor: 'pointer',
                            outline: 'none',
                            padding: 0
                          }}
                        >
                          <option value="never" style={{ background: '#1c1a18' }}>Never expires</option>
                          <option value="1h" style={{ background: '#1c1a18' }}>Expires in 1 hour</option>
                          <option value="24h" style={{ background: '#1c1a18' }}>Expires in 24 hours</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQr(!showQr)}
                      style={{
                        background: 'var(--bg-raised)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text-primary)',
                        height: '34px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: '500',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <QrCode size={15} strokeWidth={1.5} />
                      <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
                    </button>
                  </div>

                  {showQr && (
                    <div
                      style={{
                        background: '#ffffff',
                        padding: '16px',
                        borderRadius: '12px',
                        alignSelf: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(getShareUrl())}`}
                        alt="Scan QR code to join"
                        style={{ width: '150px', height: '150px' }}
                      />
                      <span style={{ fontSize: '12px', color: '#1f1b16', fontWeight: '500' }}>Scan to open notebook</span>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'users' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <form onSubmit={handleInvite} style={{ display: 'flex', gap: '8px' }}>
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        gap: '8px',
                        background: 'var(--bg-deepest)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '8px',
                        padding: '0 4px 0 12px',
                        height: '38px',
                        alignItems: 'center'
                      }}
                    >
                      <UserPlus size={16} strokeWidth={1.5} color="var(--text-muted)" />
                      <input
                        type="email"
                        placeholder="Invite by email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          outline: 'none',
                          flex: 1
                        }}
                      />
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                        style={{
                          background: 'var(--bg-raised)',
                          border: '1px solid var(--border-hairline)',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                          fontWeight: '500',
                          height: '28px',
                          padding: '0 8px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          outline: 'none'
                        }}
                      >
                        <option value="view">Viewer</option>
                        <option value="comment">Commenter</option>
                        <option value="edit">Editor</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      style={{
                        background: 'var(--accent)',
                        color: '#12110f',
                        border: 'none',
                        borderRadius: '8px',
                        height: '38px',
                        padding: '0 16px',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      Invite
                    </button>
                  </form>

                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500', display: 'block', marginBottom: '10px' }}>
                      People with access ({collaborators.length})
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {collaborators.map((user) => (
                        <div
                          key={user.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: 'var(--bg-deepest)',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: '1px solid var(--border-hairline)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: user.role === 'owner' ? 'var(--accent)' : 'var(--bg-raised)',
                                color: user.role === 'owner' ? '#12110f' : 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '600',
                                fontSize: '13px',
                                overflow: 'hidden',
                                border: '1px solid var(--border-hairline)'
                              }}
                            >
                              {user.picture ? (
                                <img src={user.picture} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                user.avatar
                              )}
                            </div>
                            <div>
                              <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>
                                {user.name}
                                {user.role === 'owner' && (
                                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px', fontWeight: '400' }}>
                                    Owner
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{user.email}</span>
                            </div>
                          </div>

                          {user.role !== 'owner' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCollaborator(user.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                padding: '6px',
                                borderRadius: '6px'
                              }}
                              title="Revoke access"
                            >
                              <Trash2 size={15} strokeWidth={1.5} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '16px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500', display: 'block', marginBottom: '8px' }}>
                      Recent activity
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {activityLog.map((log) => (
                        <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{log.text}</span>
                          <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{log.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'ai' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div
                    style={{
                      background: 'var(--bg-deepest)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>
                        Session recap
                      </span>
                      <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        {collaborators.length} active
                      </span>
                    </div>

                    <p
                      style={{
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                        lineHeight: '1.6',
                        margin: 0,
                        background: 'var(--bg-card)',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-hairline)',
                        fontFamily: 'var(--font-mono)',
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {aiRecap}
                    </p>

                    <button
                      type="button"
                      onClick={generateAIRecap}
                      disabled={isGeneratingRecap}
                      style={{
                        background: 'var(--accent)',
                        color: '#12110f',
                        border: 'none',
                        borderRadius: '8px',
                        height: '38px',
                        padding: '0 16px',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        opacity: isGeneratingRecap ? 0.7 : 1
                      }}
                    >
                      <FileText size={15} strokeWidth={1.5} />
                      <span>{isGeneratingRecap ? 'Generating recap...' : 'Generate session recap'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
