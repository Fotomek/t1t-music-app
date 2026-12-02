import raw from "@/data/lyrics.json"

export type LyricLine = {
  t: number
  text: string
}

type LyricsFile = Record<string, LyricLine[]>

const lyrics = raw as LyricsFile

export function linesFor(trackId: string): LyricLine[] {
  const lines = lyrics[trackId]
  if (!Array.isArray(lines)) return []
  return lines
    .filter((line) => Number.isFinite(line.t) && typeof line.text === "string" && line.text.trim().length > 0)
    .slice()
    .sort((a, b) => a.t - b.t)
}

export function activeLineIndex(lines: LyricLine[], time: number): number {
  let active = -1
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].t <= time + 0.05) active = index
    else break
  }
  return active
}
