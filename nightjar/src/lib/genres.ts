export interface Genre {
  slug: string
  label: string
  /** The Audius genre name. Without one, the page is built from a search for `query`. */
  genre?: string
  query?: string
  hue: number
}

const byGenre = (label: string, hue: number, genre = label): Genre => ({
  slug: label.toLowerCase().replace(/[^a-z]+/g, '-'),
  label,
  genre,
  hue,
})
const byQuery = (label: string, hue: number, query = label.toLowerCase()): Genre => ({
  slug: label.toLowerCase().replace(/[^a-z]+/g, '-'),
  label,
  query,
  hue,
})

export const GENRES: Genre[] = [
  byGenre('Pop', 340),
  byGenre('Hip-Hop', 28, 'Hip-Hop/Rap'),
  byQuery('Punjabi', 12),
  byQuery('Bollywood', 320),
  byGenre('R&B and Soul', 285, 'R&B/Soul'),
  byGenre('Lo-Fi', 205),
  byGenre('Electronic', 255),
  byGenre('House', 190),
  byGenre('Rock', 2),
  byQuery('Qawwali', 45),
  byGenre('Jazz', 38),
  byGenre('Classical', 225),
  byGenre('Ambient', 172),
  byGenre('Acoustic', 55),
  byGenre('Trap', 305),
  byGenre('Techno', 240),
  byGenre('Drum and Bass', 95, 'Drum & Bass'),
  byGenre('Latin', 18),
  byGenre('Reggae', 80),
  byGenre('Folk', 68),
  byGenre('Metal', 270),
  byGenre('World', 160),
  byQuery('K-Pop', 330),
  byGenre('Soundtrack', 215),
]
