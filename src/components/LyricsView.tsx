"use client"

import { useEffect, useRef } from "react"
import { activeLineIndex, type LyricLine } from "@/lib/lyrics"

type LyricsViewProps = {
  lines: LyricLine[]
  time: number
}

export function LyricsView({ lines, time }: LyricsViewProps) {
  const activeRef = useRef<HTMLParagraphElement>(null)
  const active = activeLineIndex(lines, time)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [active])

  if (lines.length === 0) {
    return (
      <div className="lyrics lyrics-empty">
        <p>Lyrics folgen</p>
      </div>
    )
  }

  return (
    <div className="lyrics" aria-live="polite">
      {lines.map((line, index) => (
        <p key={`${line.t}-${index}`} ref={index === active ? activeRef : undefined} className={index === active ? "on" : undefined}>
          {line.text}
        </p>
      ))}
    </div>
  )
}
