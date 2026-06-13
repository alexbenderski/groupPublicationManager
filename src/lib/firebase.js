import { initializeApp } from 'firebase/app'
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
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
    members: data.members ?? null,
    lastPostedAt: null,
    lastUsedVariantId: null,
    lastPublishType: null,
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
 * publishType: 'workers' | 'clients'
 */
export async function recordPublish(groupId, variantId, publishType) {
  const now = Timestamp.now()
  await updateDoc(doc(db, 'groups', groupId), {
    lastPostedAt: now,
    lastUsedVariantId: variantId,
    lastPublishType: publishType ?? null,
  })
  await setDoc(
    doc(db, 'settings', 'global'),
    { globalLastPostedAt: now },
    { merge: true }
  )
}

// ──────────────────────────────────────────────
// Variants CRUD
// ──────────────────────────────────────────────

export function subscribeToVariants(callback) {
  return onSnapshot(collection(db, 'variants'), (snapshot) => {
    const variants = snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    callback(variants)
  })
}

export async function addVariant(data) {
  return addDoc(collection(db, 'variants'), {
    label: data.label ?? 'Новый вариант',
    text: data.text ?? '',
    type: data.type ?? 'workers',
    order: data.order ?? Date.now(),
    createdAt: Timestamp.now(),
  })
}

export async function updateVariant(id, data) {
  return updateDoc(doc(db, 'variants', id), data)
}

export async function deleteVariant(id) {
  return deleteDoc(doc(db, 'variants', id))
}

export async function seedVariantsIfEmpty(seeds) {
  const snapshot = await getDocs(collection(db, 'variants'))
  if (!snapshot.empty) return
  for (let i = 0; i < seeds.length; i++) {
    await addDoc(collection(db, 'variants'), {
      label: seeds[i].label,
      text: seeds[i].text,
      type: seeds[i].type,
      order: i,
      createdAt: Timestamp.now(),
    })
  }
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
