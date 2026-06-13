import { initializeApp } from 'firebase/app'
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyADFqKVfp0eNGd8ptoFjoo7RJRFDQeHao0",
  authDomain: "supplysupport-233fe.firebaseapp.com",
  databaseURL: "https://supplysupport-233fe-default-rtdb.firebaseio.com",
  projectId: "supplysupport-233fe",
  storageBucket: "supplysupport-233fe.firebasestorage.app",
  messagingSenderId: "583216125971",
  appId: "1:583216125971:web:605bd529686bf2aff387e6",
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)

// ──────────────────────────────────────────────
// Groups CRUD
// ──────────────────────────────────────────────

export function subscribeToGroups(callback) {
  return onSnapshot(collection(db, 'groups'), (snapshot) => {
    const groups = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
    callback(groups)
  })
}

export async function addGroup(data) {
  return addDoc(collection(db, 'groups'), {
    name: data.name ?? 'Новая группа',
    link: data.link ?? '',
    myPostLink: data.myPostLink ?? '',
    cooldownHours: data.cooldownHours ?? 24,
    members: data.members ?? '',
    lastPostedAt: null,
    lastUsedVariantId: null,
  })
}

export async function updateGroup(id, data) {
  return updateDoc(doc(db, 'groups', id), data)
}

export async function deleteGroup(id) {
  return deleteDoc(doc(db, 'groups', id))
}

/**
 * Called when user copies a text variant and "publishes" to a group.
 * Updates: lastPostedAt, lastUsedVariantId for the group, and globalLastPostedAt.
 */
export async function recordPublish(groupId, variantId) {
  const now = Timestamp.now()
  await updateDoc(doc(db, 'groups', groupId), {
    lastPostedAt: now,
    lastUsedVariantId: variantId,
  })
  await setDoc(
    doc(db, 'settings', 'global'),
    { globalLastPostedAt: now },
    { merge: true }
  )
}

// ──────────────────────────────────────────────
// Global settings
// ──────────────────────────────────────────────

export function subscribeToGlobalSettings(callback) {
  return onSnapshot(doc(db, 'settings', 'global'), (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data())
    } else {
      callback({ globalCooldownMinutes: 3, globalLastPostedAt: null })
    }
  })
}

export async function updateGlobalSettings(data) {
  return setDoc(doc(db, 'settings', 'global'), data, { merge: true })
}

export { Timestamp, serverTimestamp }
