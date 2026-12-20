const DB_NAME = 'kitchen-note-media-db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function isStaticPhotoPath(photoId?: string): boolean {
  if (!photoId) return false;
  return (
    photoId.startsWith('./') ||
    photoId.startsWith('/') ||
    photoId.startsWith('http://') ||
    photoId.startsWith('https://') ||
    photoId.startsWith('data:')
  );
}

export async function savePhotoDataUrl(id: string, dataUrl: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(dataUrl, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadPhotoDataUrl(photoId?: string): Promise<string | null> {
  if (!photoId) return null;
  if (isStaticPhotoPath(photoId)) return photoId;

  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(photoId);
      req.onsuccess = () => {
        db.close();
        resolve(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function deletePhotoDataUrl(photoId?: string): Promise<void> {
  if (!photoId || isStaticPhotoPath(photoId)) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(photoId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore cleanup errors
  }
}

export async function exportMediaMap(photoIds: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const uniqueIds = Array.from(new Set(photoIds.filter((id) => id && !isStaticPhotoPath(id))));
  if (uniqueIds.length === 0) return result;

  const db = await openMediaDb();
  try {
    const batchSize = 50;
    for (let i = 0; i < uniqueIds.length; i += batchSize) {
      const chunk = uniqueIds.slice(i, i + batchSize);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        for (const id of chunk) {
          const req = store.get(id);
          req.onsuccess = () => {
            if (typeof req.result === 'string') {
              result[id] = req.result;
            }
          };
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error('사진 내보내기 트랜잭션이 중단되었습니다.'));
      });
    }
    return result;
  } finally {
    db.close();
  }
}

export async function importMediaMap(media?: Record<string, string>): Promise<number> {
  if (!media || typeof media !== 'object') return 0;
  const entries = Object.entries(media).filter(
    ([id, dataUrl]) => Boolean(id) && typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')
  );
  if (entries.length === 0) return 0;

  const db = await openMediaDb();
  try {
    const batchSize = 25;
    for (let i = 0; i < entries.length; i += batchSize) {
      const chunk = entries.slice(i, i + batchSize);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const [id, dataUrl] of chunk) {
          store.put(dataUrl, id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error('사진 저장 트랜잭션이 중단되었습니다.'));
      });
    }
    return entries.length;
  } finally {
    db.close();
  }
}

export function compressImageFile(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('올바른 이미지 형식이 아닙니다.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('이미지 압축 컨텍스트를 생성할 수 없습니다.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function generatePhotoId(): string {
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
