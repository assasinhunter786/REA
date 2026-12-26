/** Downloaded audio and covers, kept in the browser's database. */
type Store = 'audio' | 'covers'

let opening: Promise<IDBDatabase> | undefined

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('nightjar-offline', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('audio')
      request.result.createObjectStore('covers')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  opening.catch(() => (opening = undefined))
  return opening
}

async function run<T>(store: Store, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode)
    const request = work(transaction.objectStore(store))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onerror = transaction.onabort = () => reject(transaction.error ?? request.error)
  })
}

export const put = (store: Store, key: string, blob: Blob) => run(store, 'readwrite', (s) => s.put(blob, key))
export const read = (store: Store, key: string): Promise<Blob | undefined> => run(store, 'readonly', (s) => s.get(key))
export const remove = (store: Store, key: string) => run(store, 'readwrite', (s) => s.delete(key))
