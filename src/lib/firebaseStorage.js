/**
 * Firebase Storage helpers. Uploads are optional: the app is fully usable
 * without Storage (profile photos come from the sign-in provider), and Storage
 * requires the Blaze plan on newer Firebase projects. See SETUP.md.
 */
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, storage } from "./firebase";

const MAX_BYTES = 5 * 1024 * 1024;

function requireStorage() {
  if (!storage || !auth?.currentUser) {
    throw new Error("Sign in and configure Firebase Storage to upload images.");
  }
  return storage;
}

async function upload(path, file) {
  if (!file) throw new Error("Choose an image first.");
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
    throw new Error("Use a PNG, JPEG, WebP or GIF image.");
  }
  if (file.size > MAX_BYTES) throw new Error("Images must be 5 MB or smaller.");
  const store = requireStorage();
  const target = ref(store, path);
  await uploadBytes(target, file, { contentType: file.type });
  return getDownloadURL(target);
}

export function uploadProfilePhoto(file) {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error("Sign in first.");
  return upload(`users/${uid}/profile/avatar`, file);
}

export function uploadTripImage(tripId, file) {
  const uid = auth?.currentUser?.uid;
  if (!uid || !tripId) throw new Error("Sign in first.");
  const name = `${Date.now()}-${String(file?.name || "photo").replace(/[^\w.-]/g, "_")}`;
  return upload(`trips/${uid}/${tripId}/${name}`, file);
}
