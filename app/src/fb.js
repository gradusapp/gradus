// Firebase layer for Gradus: login and cloud data with offline cache.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut, updateProfile, GoogleAuthProvider, signInWithPopup,
  signInWithRedirect, getRedirectResult, browserLocalPersistence, setPersistence
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  doc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, collection, query, where, orderBy, limit,
  onSnapshot, serverTimestamp
} from 'firebase/firestore';
import { connectAuthEmulator } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyAEv4ESrWMyc4SSvKPLGj3ODOwoBijqUMQ',
  authDomain: 'kaizen-a0287.firebaseapp.com',
  projectId: 'kaizen-a0287',
  storageBucket: 'kaizen-a0287.firebasestorage.app',
  messagingSenderId: '548231505517',
  appId: '1:548231505517:web:68210ea1bad62bd104c164'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'es';
setPersistence(auth, browserLocalPersistence).catch(() => {});
let db;
try {
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
} catch (e) {
  db = initializeFirestore(app, {});
}

// Solo para pruebas locales con el emulador de Firebase.
const EMU = location.hostname === 'localhost' && /[?&]emu\b/.test(location.search);
if (EMU) {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8080);
}
const ADMIN = 'YtqF1XSlJKW81qOp1NxcClf9Bmz1';
const ts = v => (v && v.toMillis ? v.toMillis() : 0);
const plain = d => { const x = d.data({ serverTimestamps: 'estimate' }); for (const k of ['at', 'sent']) if (k in x) x[k] = ts(x[k]); return x; };

const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

const ERR = {
  'auth/invalid-email': 'Ese mail no es válido.',
  'auth/missing-password': 'Escribí la contraseña.',
  'auth/invalid-credential': 'Mail o contraseña incorrectos.',
  'auth/wrong-password': 'Mail o contraseña incorrectos.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese mail.',
  'auth/email-already-in-use': 'Ya hay una cuenta con ese mail. Probá entrar.',
  'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá un rato y probá de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Para entrar la primera vez necesitás internet.',
  'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de terminar.',
  'auth/cancelled-popup-request': 'Se cerró la ventana de Google antes de terminar.',
  'auth/user-disabled': 'Esta cuenta está desactivada.'
};
const msg = e => ERR[e && e.code] || 'No se pudo completar. Probá de nuevo.';

window.KFB = {
  msg,
  onUser: cb => onAuthStateChanged(auth, cb),
  user: () => auth.currentUser,
  login: (email, pass) => signInWithEmailAndPassword(auth, email, pass),
  register: async (name, email, pass) => {
    const c = await createUserWithEmailAndPassword(auth, email, pass);
    if (name) await updateProfile(c.user, { displayName: name });
    return c;
  },
  reset: email => sendPasswordResetEmail(auth, email),
  google: () => {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    return signInWithPopup(auth, p).catch(e => {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return signInWithRedirect(auth, p);
      throw e;
    });
  },
  redirectResult: () => getRedirectResult(auth).catch(() => null),
  logout: () => signOut(auth),
  standalone,
  // data
  watchMain: (uid, cb, err) => onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: false }, s => cb(s.exists() ? s.data() : null, s.metadata.hasPendingWrites, s.metadata.fromCache), err),
  watchSessions: (uid, cb, err) => onSnapshot(collection(db, 'users', uid, 'sessions'), s => cb(s.docs.map(d => d.data()), s.metadata.hasPendingWrites, s.metadata.fromCache), err),
  saveMain: (uid, data) => setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }),
  saveSession: (uid, ses) => setDoc(doc(db, 'users', uid, 'sessions', ses.id), ses),
  delSession: (uid, id) => deleteDoc(doc(db, 'users', uid, 'sessions', id)),
  // entrenadores
  isAdmin: uid => uid === ADMIN,
  watchTrainer: (uid, cb) => onSnapshot(doc(db, 'trainers', uid), s => cb(s.exists() ? plain(s) : null), () => cb(null)),
  requestTrainer: (uid, name, email) => setDoc(doc(db, 'trainers', uid), { name, email, status: 'pending', at: serverTimestamp() }),
  dropTrainer: uid => deleteDoc(doc(db, 'trainers', uid)),
  watchTrainerReqs: cb => onSnapshot(collection(db, 'trainers'), s => cb(s.docs.map(d => ({ uid: d.id, ...plain(d) }))), e => console.warn(e)),
  setTrainerStatus: (uid, status) => updateDoc(doc(db, 'trainers', uid), { status }),
  claimCode: (code, uid, name) => setDoc(doc(db, 'codes', code), { uid, name }),
  dropCode: code => deleteDoc(doc(db, 'codes', code)),
  getCode: async code => { const s = await getDoc(doc(db, 'codes', code)); return s.exists() ? s.data() : null; },
  createLink: (sid, l) => setDoc(doc(db, 'links', sid), { trainer: l.trainer, trainerName: l.trainerName, studentName: l.studentName, code: l.code, share: false, at: serverTimestamp() }),
  watchMyLink: (uid, cb) => onSnapshot(doc(db, 'links', uid), s => cb(s.exists() ? plain(s) : null), () => cb(null)),
  setShare: (uid, share) => updateDoc(doc(db, 'links', uid), { share }),
  delLink: sid => deleteDoc(doc(db, 'links', sid)),
  watchStudents: (uid, cb) => onSnapshot(query(collection(db, 'links'), where('trainer', '==', uid)), s => cb(s.docs.map(d => ({ sid: d.id, ...plain(d) }))), e => console.warn(e)),
  watchInbox: (sid, cb) => onSnapshot(collection(db, 'links', sid, 'routines'), s => cb(s.docs.map(d => ({ rid: d.id, ...plain(d) }))), e => console.warn(e)),
  sendRoutine: (sid, by, byName, r) => setDoc(doc(collection(db, 'links', sid, 'routines')), { r, by, byName, used: false, sent: serverTimestamp() }),
  markUsed: (sid, rid, used) => updateDoc(doc(db, 'links', sid, 'routines', rid), { used }),
  sharedSessions: async sid => (await getDocs(query(collection(db, 'users', sid, 'sessions'), orderBy('date', 'desc'), limit(15)))).docs.map(d => d.data())
};
window.dispatchEvent(new Event('kfb-ready'));
