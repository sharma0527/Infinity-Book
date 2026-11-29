import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, User, ArrowRight, Loader, BookOpen } from 'lucide-react';
import { auth, googleProvider, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, signInWithPopup, signOut } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleAuth = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          provider: 'google',
          emailVerified: user.emailVerified,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString()
        });
      } else {
        await setDoc(userRef, { lastLogin: new Date().toISOString() }, { merge: true });
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isLogin) {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const user = result.user;

        if (!user.emailVerified) {
          await signOut(auth);
          throw new Error('Please verify your email before signing in.');
        }

        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            name: user.email.split('@')[0],
            email: user.email,
            photoURL: '',
            provider: 'password',
            emailVerified: true,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString()
          });
        } else {
          await setDoc(userRef, { lastLogin: new Date().toISOString() }, { merge: true });
        }

        onSuccess();
        onClose();
      } else {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const result = await createUserWithEmailAndPassword(auth, email, password);
        const user = result.user;

        await sendEmailVerification(user);

        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          name: name,
          email: user.email,
          photoURL: '',
          provider: 'password',
          emailVerified: false,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString()
        });

        await signOut(auth);
        setSuccessMsg('Verification email sent. Check your inbox before signing in.');
        setIsLogin(true);
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      console.error(err);
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={styles.overlay}>
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={styles.backdrop}
            onClick={onClose}
          />
          <Motion.div
            initial={{ scale: 0.97, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={styles.modal}
          >
            <button type="button" onClick={onClose} style={styles.closeButton} aria-label="Close sign in dialog">
              <X size={16} strokeWidth={1.5} color="var(--text-secondary)" />
            </button>

            <div style={styles.header}>
              <div style={styles.iconContainer}>
                <BookOpen size={20} strokeWidth={1.5} color="var(--accent)" />
              </div>
              <h2 style={styles.title}>{isLogin ? 'Sign in to Infinity Book' : 'Create account'}</h2>
              <p style={styles.subtitle}>
                {isLogin
                  ? 'Sync pages across devices and collaborate live'
                  : 'Create an account to save and share notebooks'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={loading}
              style={styles.googleButton}
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                style={{ width: '16px', height: '16px' }}
              />
              <span>Continue with Google</span>
            </button>

            <div style={styles.divider}>
              <div style={styles.dividerLine} />
              <span style={styles.dividerText}>or</span>
              <div style={styles.dividerLine} />
            </div>

            <form onSubmit={handleSubmit} style={styles.form}>
              {!isLogin && (
                <div style={styles.inputGroup}>
                  <User size={16} strokeWidth={1.5} color="var(--text-muted)" style={styles.inputIcon} />
                  <input
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={styles.input}
                    required={!isLogin}
                  />
                </div>
              )}

              <div style={styles.inputGroup}>
                <Mail size={16} strokeWidth={1.5} color="var(--text-muted)" style={styles.inputIcon} />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.inputGroup}>
                <Lock size={16} strokeWidth={1.5} color="var(--text-muted)" style={styles.inputIcon} />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              {!isLogin && (
                <div style={styles.inputGroup}>
                  <Lock size={16} strokeWidth={1.5} color="var(--text-muted)" style={styles.inputIcon} />
                  <input
                    type="password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={styles.input}
                    required={!isLogin}
                  />
                </div>
              )}

              {error && (
                <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={styles.error}>
                  {error}
                </Motion.div>
              )}

              {successMsg && (
                <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={styles.success}>
                  {successMsg}
                </Motion.div>
              )}

              <button type="submit" disabled={loading} style={styles.submitButton}>
                {loading ? <Loader size={16} strokeWidth={1.5} className="spin" /> : <span>{isLogin ? 'Sign in' : 'Create account'}</span>}
                {!loading && <ArrowRight size={16} strokeWidth={1.5} />}
              </button>
            </form>

            <div style={styles.footer}>
              <p style={styles.footerText}>
                {isLogin ? 'New to Infinity Book? ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                    setSuccessMsg('');
                  }}
                  style={styles.toggleButton}
                >
                  {isLogin ? 'Create account' : 'Sign in'}
                </button>
              </p>
            </div>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 9999
  },
  backdrop: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(12, 11, 9, 0.78)'
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: '400px',
    background: 'var(--bg-card)',
    border: '1px solid var(--border-strong)',
    borderRadius: '16px',
    padding: '28px 24px',
    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
    zIndex: 1,
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  closeButton: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    background: 'var(--bg-raised)',
    border: '1px solid var(--border-hairline)',
    borderRadius: '8px',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  header: {
    textAlign: 'center',
    marginBottom: '24px'
  },
  iconContainer: {
    width: '40px',
    height: '40px',
    background: 'var(--bg-raised)',
    border: '1px solid var(--border-strong)',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px'
  },
  title: {
    margin: '0 0 6px',
    color: 'var(--text-primary)',
    fontSize: '20px',
    fontWeight: '600',
    letterSpacing: '-0.01em'
  },
  subtitle: {
    margin: 0,
    color: 'var(--text-secondary)',
    fontSize: '14px',
    lineHeight: '1.45'
  },
  googleButton: {
    width: '100%',
    height: '40px',
    background: 'var(--text-primary)',
    color: 'var(--bg-deepest)',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    cursor: 'pointer',
    marginBottom: '20px'
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '20px'
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    background: 'var(--border-hairline)'
  },
  dividerText: {
    color: 'var(--text-muted)',
    padding: '0 12px',
    fontSize: '12px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  inputGroup: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    pointerEvents: 'none'
  },
  input: {
    width: '100%',
    height: '40px',
    background: 'var(--bg-raised)',
    border: '1px solid var(--border-strong)',
    borderRadius: '8px',
    padding: '0 12px 0 38px',
    color: 'var(--text-primary)',
    fontSize: '14px',
    outline: 'none'
  },
  error: {
    color: 'var(--negative)',
    fontSize: '13px',
    background: 'rgba(229, 72, 77, 0.1)',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid rgba(229, 72, 77, 0.24)'
  },
  success: {
    color: 'var(--positive)',
    fontSize: '13px',
    background: 'rgba(76, 195, 138, 0.1)',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid rgba(76, 195, 138, 0.24)',
    textAlign: 'center'
  },
  submitButton: {
    height: '40px',
    background: 'var(--accent)',
    border: 'none',
    borderRadius: '8px',
    color: '#12110f',
    fontSize: '14px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    cursor: 'pointer',
    marginTop: '4px'
  },
  footer: {
    textAlign: 'center',
    marginTop: '20px',
    paddingTop: '16px',
    borderTop: '1px solid var(--border-hairline)'
  },
  footerText: {
    margin: 0,
    color: 'var(--text-secondary)',
    fontSize: '13px'
  },
  toggleButton: {
    background: 'none',
    border: 'none',
    color: 'var(--accent)',
    fontWeight: '500',
    cursor: 'pointer',
    padding: 0,
    fontSize: '13px'
  }
};
