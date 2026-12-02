export type Track = {
  id: string
  title: string
  artist: string
  audio: string | null
  cover: string | null
  duration: number | null
  available: boolean
  note?: string
  externalUrl?: string
}

export type TrackCatalog = {
  tracks: Track[]
}
