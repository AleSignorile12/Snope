import { listenTo, type Heard } from './drops'
import type { Track } from './tracks'

/** Songs the player added from their own files. They stay in this browser and are never sent anywhere. */
export interface Song { id: string; title: string; file: Blob; drops: number[]; /** Missing in songs added before 2026-12-28. */ beats?: number[] }
export const MOST_SONGS = 30
const BIGGEST = 60e6

const done = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => {
  r.onsuccess = () => yes(r.result)
  r.onerror = () => no(r.error)
})
const box = async (mode: IDBTransactionMode) => {
  const open = indexedDB.open('snope-songs', 1)
  open.onupgradeneeded = () => open.result.createObjectStore('songs', { keyPath: 'id' })
  return (await done(open)).transaction('songs', mode).objectStore('songs')
}

let songs: Song[] = []
let read = false
const urls = new Map<string, string>()

export const mine = {
  /** Reads what was saved. A private window has nothing, and that is fine. */
  async load() {
    if (read) return
    read = true
    try { songs = await done((await box('readonly')).getAll() as IDBRequest<Song[]>) } catch { songs = [] }
    // Songs from before we listened for the beat: heard again, one by one, without holding anything up.
    void (async () => {
      for (const s of songs.filter((o) => !o.beats)) try {
        Object.assign(s, await listenTo(s.file))
        if (songs.includes(s)) await done((await box('readwrite')).put(s))
      } catch { s.beats = [] }
    })()
  },
  get tracks(): Track[] {
    return songs.map(({ id, title, file, drops, beats }) => {
      if (!urls.has(id)) urls.set(id, URL.createObjectURL(file))
      return { id, title, by: 'From your files', file: urls.get(id)!, drops, beats }
    })
  },
  /** Says in words what went wrong, or nothing. */
  async add(file: File): Promise<string> {
    if (songs.length >= MOST_SONGS) return `${MOST_SONGS} songs is the most. Remove one first.`
    const title = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Untitled'
    if (file.size > BIGGEST) return `${title} is over 60 MB. Try an MP3 of it.`
    let heard: Heard
    try { heard = await listenTo(file) } catch { return `${title} won’t play here. Songs saved inside a music app are locked, so use a file like an MP3.` }
    // The name keeps them in the order they were added.
    const song: Song = { id: `${String(Date.now()).padStart(15, '0')}-${songs.length}`, title, file: new Blob([await file.arrayBuffer()], { type: file.type }), ...heard }
    songs.push(song)
    try { await done((await box('readwrite')).put(song)) } catch { return `${title} plays now, but there’s no room to keep it for next time.` }
    return ''
  },
  async remove(id: string) {
    songs = songs.filter((s) => s.id !== id)
    const url = urls.get(id)
    if (url) URL.revokeObjectURL(url)
    urls.delete(id)
    try { await done((await box('readwrite')).delete(id)) } catch { /* it was never saved */ }
  },
}
