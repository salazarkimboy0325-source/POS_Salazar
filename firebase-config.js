const firebaseConfig = {
  apiKey: "AIzaSyB7vVOatydHKUj9JENusOYxBWBLmKXdHr0",
  authDomain: "motor-parts-pos-1c08e.firebaseapp.com",
  projectId: "motor-parts-pos-1c08e",
  storageBucket: "motor-parts-pos-1c08e.firebasestorage.app",
  messagingSenderId: "650743742615",
  appId: "1:650743742615:web:3b8d22e2a925467f3a69d2"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Enable offline persistence
// cacheSizeBytes is optional but improves control over local cache usage.
db.enablePersistence({
    synchronizeTabs: true,
    cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED
}).catch((err) => {
    // If persistence can't be enabled due to multiple tabs, fall back silently.
    if (err && err.code === 'failed-precondition') {
        db.enablePersistence().catch(() => {});
    } else {
        console.warn('Firestore persistence warning:', err);
    }
});

