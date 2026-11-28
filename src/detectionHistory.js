const DB_NAME = 'plantcare-detections'
const STORE_NAME = 'results'

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transact(mode, operation) {
  const db = await database()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode)
      const request = operation(tx.objectStore(STORE_NAME))
      let result
      request.onsuccess = () => { result = request.result }
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error)
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export async function saveDetection(result) {
  const saved = { ...result, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  await transact('readwrite', (store) => store.add(saved))
  return saved
}

export async function listDetections() {
  const results = await transact('readonly', (store) => store.getAll())
  return results.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const getDetection = (id) => transact('readonly', (store) => store.get(id))
export const deleteDetection = (id) => transact('readwrite', (store) => store.delete(id))
