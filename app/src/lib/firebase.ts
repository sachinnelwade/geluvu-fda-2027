import { getApp, getApps, initializeApp } from 'firebase/app';

// Firebase web configuration is public client configuration, not an admin credential.
export const firebaseConfig = {
  apiKey: 'AIzaSyDfaPyimZP39uGsVnZ1iOsW4ZlRb646_rU',
  authDomain: 'airbnbtest-fd0d3.firebaseapp.com',
  projectId: 'airbnbtest-fd0d3',
  storageBucket: 'airbnbtest-fd0d3.firebasestorage.app',
  messagingSenderId: '260136320418',
  appId: '1:260136320418:web:d4930579ff35b47c0d86fb',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
