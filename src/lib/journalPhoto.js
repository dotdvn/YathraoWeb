/**
 * Client-side photo preparation for the travel journal.
 *
 * Photos are uploaded to Firebase Storage when the traveller is signed in and
 * Storage is configured. Otherwise they are compressed here and stored inline
 * with the journal entry, which keeps working in the local-only mode. The
 * inline path is deliberately small so a trip document stays well within
 * Firestore's 1 MB limit.
 */
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, storage } from "./firebase";

const INLINE_LIMIT = 260_000; // characters of base64 ≈ 195 KB

export function compressImage(file, { maxSize = 900, quality = 0.62 } = {}) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file?.type || "")) {
      reject(new Error("Use a PNG, JPEG, WebP or GIF image."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("That image could not be opened."));
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function prepareJournalPhoto(file, tripId) {
  if (!file) throw new Error("Choose a photo first.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Photos must be 8 MB or smaller.");
  if (auth?.currentUser && storage && tripId && tripId !== "draft") {
    try {
      const target = ref(storage, `trips/${auth.currentUser.uid}/${tripId}/journal-${Date.now()}-${String(file.name || "photo").replace(/[^\w.-]/g, "_")}`);
      await uploadBytes(target, file, { contentType: file.type });
      return getDownloadURL(target);
    } catch {
      /* Storage is optional — fall through to the inline copy. */
    }
  }
  const dataUrl = await compressImage(file);
  if (dataUrl.length > INLINE_LIMIT) {
    throw new Error("That photo is still too large. Try a smaller image.");
  }
  return dataUrl;
}
