"use client"

import Image from "next/image"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react"
import catalog from "@/data/tracks.json"
import type { Track } from "@/lib/types"
import { linesFor } from "@/lib/lyrics"
import { removeAudio, saveAudio, savedAudioPaths } from "@/lib/offline"
import { assetPath } from "@/lib/paths"
import { formatTime } from "@/lib/time"
import { FanMail } from "./FanMail"
import { LyricsView } from "./LyricsView"
import { Wordmark } from "./Wordmark"
import ceoPortrait from "../../public/brand/thomas-malyska-ceo.jpg"

const tracks = (catalog.tracks as Track[]).map((item) => ({
  ...item,
  audio: item.audio ? assetPath(item.audio) : item.audio,
  cover: item.cover ? assetPath(item.cover) : item.cover,
}))

type Theme = "light" | "dark"
type View = "home" | "player"

function themeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light"
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  return () => observer.disconnect()
}

function playbackError(reason: unknown) {
  const name = reason instanceof DOMException ? reason.name : ""
  if (name === "NotAllowedError") {
    return "Die Wiedergabe wurde vom Browser blockiert. Bitte erneut auf Start tippen."
  }
  return "Die Audiodatei konnte nicht geladen werden."
}

function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path
  return `${window.location.origin}${assetPath(path)}`
}

export function MusicApp() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const theme = useSyncExternalStore(subscribeTheme, themeSnapshot, (): Theme => "light")
  const [view, setView] = useState<View>("home")
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [started, setStarted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showLyrics, setShowLyrics] = useState(false)
  const [saved, setSaved] = useState<string[]>([])
  const [saving, setSaving] = useState<string | null>(null)

  const track = tracks[index]

  const applyTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next
    localStorage.setItem("t1t-theme", next)
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute("content", next === "dark" ? "#000000" : "#ffffff")
  }, [])

  const syncSession = useCallback((item: Track, isPlaying: boolean) => {
    if (!("mediaSession" in navigator)) return
    const artwork = [
      { src: absoluteUrl("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
      { src: absoluteUrl("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ]
    navigator.mediaSession.metadata = new MediaMetadata({
      title: item.title,
      artist: item.artist,
      album: "T1T MUSIC",
      artwork,
    })
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused"
  }, [])

  const openIndex = useCallback(
    (nextIndex: number, autoplay: boolean) => {
      const item = tracks[nextIndex]
      if (!item) return
      setIndex(nextIndex)
      setView("player")
      setStarted(true)
      setError(null)
      setCurrent(0)
      const audio = audioRef.current
      if (!audio) return

      if (!item.available || !item.audio) {
        audio.pause()
        audio.removeAttribute("src")
        audio.load()
        setPlaying(false)
        setDuration(item.duration ?? 0)
        syncSession(item, false)
        return
      }

      const nextSrc = absoluteUrl(item.audio)
      if (audio.src !== nextSrc) {
        audio.src = item.audio
        audio.load()
      }
      setDuration(item.duration ?? 0)
      syncSession(item, autoplay)
      if (autoplay) {
        audio
          .play()
          .then(() => setPlaying(true))
          .catch((reason: unknown) => {
            setPlaying(false)
            setError(playbackError(reason))
          })
      }
    },
    [syncSession],
  )

  const toggle = useCallback(() => {
    const audio = audioRef.current
    const item = tracks[index]
    if (!audio || !item.available || !item.audio) return
    if (!audio.src) {
      openIndex(index, true)
      return
    }
    if (audio.paused) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch((reason: unknown) => setError(playbackError(reason)))
    } else {
      audio.pause()
      setPlaying(false)
    }
  }, [index, openIndex])

  const go = useCallback(
    (step: number) => {
      const next = (index + step + tracks.length) % tracks.length
      const shouldPlay = playing && tracks[next].available
      openIndex(next, shouldPlay)
    },
    [index, openIndex, playing],
  )

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTime = () => {
      setCurrent(audio.currentTime)
      if ("mediaSession" in navigator && Number.isFinite(audio.duration)) {
        try {
          navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: Math.min(audio.currentTime, audio.duration),
          })
        } catch {
          /* iOS can reject a position past the reported duration. */
        }
      }
    }
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration)
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      setPlaying(false)
      const next = (index + 1) % tracks.length
      openIndex(next, tracks[next].available)
    }
    const onError = () => {
      setPlaying(false)
      setError("Die Audiodatei konnte nicht geladen werden.")
    }
    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("loadedmetadata", onMeta)
    audio.addEventListener("durationchange", onMeta)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)
    audio.addEventListener("ended", onEnded)
    audio.addEventListener("error", onError)
    return () => {
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("loadedmetadata", onMeta)
      audio.removeEventListener("durationchange", onMeta)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
      audio.removeEventListener("ended", onEnded)
      audio.removeEventListener("error", onError)
    }
  }, [index, openIndex])

  useEffect(() => {
    if (!("mediaSession" in navigator)) return
    const audio = audioRef.current
    try {
      navigator.mediaSession.setActionHandler("play", () => audio?.play())
      navigator.mediaSession.setActionHandler("pause", () => audio?.pause())
      navigator.mediaSession.setActionHandler("previoustrack", () => go(-1))
      navigator.mediaSession.setActionHandler("nexttrack", () => go(1))
      navigator.mediaSession.setActionHandler("seekbackward", (details) => {
        if (!audio) return
        audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset ?? 10))
      })
      navigator.mediaSession.setActionHandler("seekforward", (details) => {
        if (!audio) return
        const limit = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + 10
        audio.currentTime = Math.min(limit, audio.currentTime + (details.seekOffset ?? 10))
      })
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (!audio || details.seekTime == null) return
        audio.currentTime = details.seekTime
      })
    } catch {
      /* Some browsers expose Media Session without every action. */
    }
  }, [go])

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker.register(assetPath("/sw.js"), { scope: assetPath("/") }).catch(() => {})
    let cancel = false
    savedAudioPaths()
      .then((paths) => {
        if (!cancel) setSaved(paths)
      })
      .catch(() => {})
    return () => {
      cancel = true
    }
  }, [])

  const toggleSaved = useCallback(async (item: Track) => {
    if (!item.audio) return
    setSaving(item.id)
    try {
      if (saved.includes(item.audio)) {
        await removeAudio(item.audio)
        setSaved((currentSaved) => currentSaved.filter((path) => path !== item.audio))
      } else {
        await saveAudio(item.audio)
        setSaved((currentSaved) => (currentSaved.includes(item.audio!) ? currentSaved : [...currentSaved, item.audio!]))
      }
    } catch {
      setError("Das Stück konnte nicht für offline gesichert werden.")
    } finally {
      setSaving(null)
    }
  }, [saved])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "A" || target.tagName === "BUTTON")) return
      if (view !== "player") return
      event.preventDefault()
      toggle()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle, view])

  const shownDuration = duration || track.duration || 0
  const progress = shownDuration > 0 ? Math.min(100, (current / shownDuration) * 100) : 0
  const seekStyle = useMemo(() => ({ "--p": `${progress}%` }) as CSSProperties, [progress])

  return (
    <div className="app">
      <audio ref={audioRef} preload="metadata" playsInline />
      <div className="frame">
        <header className="top">
          <button type="button" onClick={() => setView("home")} aria-label="Zur Startseite">
            <Wordmark />
          </button>
          <div className="top-actions">
            <a className="text-btn" href="#stuecke">
              Stücke
            </a>
            <a className="text-btn" href="#ceo">
              CEO
            </a>
            <a className="text-btn" href="#fanpost">
              Post
            </a>
            <button
              type="button"
              className="text-btn"
              onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? "Hell" : "Dunkel"}
            </button>
          </div>
        </header>

        <main>
          <section className="hero" aria-labelledby="lead">
            <p className="kicker">Deggendorf</p>
            <Wordmark size="hero" />
            <span className="rule" aria-hidden="true" />
            <SignalLine />
            <h1 id="lead" className="lead">
              Das Zuhause des Musikprojekts von Thomas Malyska.
            </h1>
            <p className="sub">Wenige Stücke, klar gesetzt. T1T MUSIC kommt aus Deggendorf.</p>
            <a className="solid" href="#stuecke">
              Stücke anhören
            </a>
          </section>

          <section className="section" id="stuecke" aria-labelledby="stuecke-title">
            <h2 id="stuecke-title" className="label">
              Stücke
            </h2>
            <ol className="track-list">
              {tracks.map((item, itemIndex) => (
                <li key={item.id} className="track-row">
                  <button
                    type="button"
                    className="track"
                    aria-current={started && itemIndex === index ? "true" : undefined}
                    onClick={() => openIndex(itemIndex, item.available)}
                  >
                    <span className="track-no">0{itemIndex + 1}</span>
                    <span className="track-title">{item.title}</span>
                    <span className="track-artist">
                      {item.artist}
                      {item.audio && saved.includes(item.audio) && <span className="badge">Offline</span>}
                    </span>
                    <span className={`track-meta${item.available ? "" : " wait"}`}>
                      {item.available ? formatTime(item.duration ?? 0) : item.note}
                    </span>
                  </button>
                  {item.audio && (
                    <button
                      type="button"
                      className={`save-btn${saved.includes(item.audio) ? " on" : ""}`}
                      onClick={() => toggleSaved(item)}
                      disabled={saving === item.id}
                    >
                      {saving === item.id ? "Sichert…" : saved.includes(item.audio) ? "Entfernen" : "Sichern"}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section className="section" id="ceo" aria-labelledby="ceo-title">
            <h2 id="ceo-title" className="label">
              CEO
            </h2>
            <figure className="person">
              <Image
                className="portrait"
                src={ceoPortrait}
                alt="Thomas Malyska, schwarz-weißes Porträt vor dunklem Grund"
                width={1500}
                height={1974}
                priority
              />
              <figcaption>
                <strong>Thomas Malyska</strong>
                <span className="role">CEO · T1T MUSIC</span>
              </figcaption>
            </figure>
            <p className="sub" style={{ marginTop: 18 }}>
              Thomas Malyska führt T1T MUSIC aus Deggendorf.
            </p>
          </section>

          <FanMail />
        </main>

        <footer className="foot">
          <p>T1T MUSIC · Deggendorf</p>
          <p>
            <a href="#fanpost">Fanpost</a>
          </p>
          <p>Keine Konten. Kein Tracking.</p>
        </footer>
      </div>

      {view === "player" && (
        <section className="player" aria-label="Player">
          <div className="player-top">
            <button type="button" className="text-btn" onClick={() => setView("home")}>
              Zurück
            </button>
            <Wordmark />
            <div className="player-actions">
              <button type="button" className="text-btn" onClick={() => setShowLyrics((open) => !open)} aria-pressed={showLyrics}>
                {showLyrics ? "Cover" : "Text"}
              </button>
              {track.audio && (
                <button
                  type="button"
                  className={`text-btn${saved.includes(track.audio) ? " on" : ""}`}
                  onClick={() => toggleSaved(track)}
                  disabled={saving === track.id}
                >
                  {saving === track.id ? "Sichert…" : saved.includes(track.audio) ? "Offline" : "Sichern"}
                </button>
              )}
            </div>
          </div>
          <div className="player-body">
            {showLyrics ? (
              <LyricsView lines={linesFor(track.id)} time={current} />
            ) : (
              <div className="cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={track.cover ?? assetPath("/brand/t1t-core-music-square.jpg")} alt="" />
              </div>
            )}
            <h2>{track.title}</h2>
            <p className="artist">{track.artist}</p>
            <div className="seek-wrap">
              <div className="times">
                <span>{formatTime(current)}</span>
                <span>{formatTime(shownDuration)}</span>
              </div>
              <input
                className="seek"
                type="range"
                min={0}
                max={shownDuration || 0}
                step={0.1}
                value={Math.min(current, shownDuration || 0)}
                disabled={!track.available || shownDuration <= 0}
                aria-label="Position"
                aria-valuetext={`${formatTime(current)} von ${formatTime(shownDuration)}`}
                style={seekStyle}
                onChange={(event) => {
                  const audio = audioRef.current
                  const value = Number(event.target.value)
                  setCurrent(value)
                  if (audio && track.available) audio.currentTime = value
                }}
              />
            </div>
            <div className="transport">
              <button type="button" onClick={() => go(-1)} aria-label="Vorheriges Stück">
                Vorher
              </button>
              <button
                type="button"
                className="play"
                onClick={toggle}
                disabled={!track.available}
                aria-label={playing ? "Pause" : "Wiedergabe"}
              >
                {playing ? "Pause" : "Start"}
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Nächstes Stück">
                Weiter
              </button>
            </div>
            {!track.available && (
              <p className="notice">
                <strong>{track.note ?? "Bald verfügbar"}</strong>
                Dieses Stück ist noch nicht in der App.
                {track.externalUrl && (
                  <>
                    {" "}
                    <a href={track.externalUrl} target="_blank" rel="noreferrer">
                      Vorversion öffnen
                    </a>
                  </>
                )}
              </p>
            )}
            {track.available && track.externalUrl && (
              <p className="suno">
                <a href={track.externalUrl} target="_blank" rel="noreferrer">
                  Auch auf Suno
                </a>
              </p>
            )}
            {error && <p className="error">{error}</p>}
          </div>
        </section>
      )}

      {started && view === "home" && (
        <div className="mini">
          <button type="button" className="mini-open" onClick={() => setView("player")}>
            <strong>{track.title}</strong>
            <span>{track.available ? (playing ? "Läuft" : "Pause") : track.note}</span>
          </button>
          <button
            type="button"
            className="play"
            onClick={toggle}
            disabled={!track.available}
            aria-label={playing ? "Pause" : "Wiedergabe"}
          >
            {playing ? "Pause" : "Start"}
          </button>
        </div>
      )}
    </div>
  )
}

function SignalLine() {
  return (
    <svg className="signal" viewBox="0 0 800 220" fill="none" aria-hidden="true">
      <g fill="currentColor">
        <circle cx="18" cy="168" r="1.2" opacity=".35" />
        <circle cx="28" cy="92" r="1.4" opacity=".45" />
        <circle cx="36" cy="140" r="1.1" opacity=".7" />
        <circle cx="44" cy="48" r="1.6" opacity=".4" />
        <circle cx="52" cy="188" r="1.2" opacity=".55" />
        <circle cx="60" cy="110" r="1.3" opacity=".8" />
        <circle cx="70" cy="64" r="1.1" opacity=".45" />
        <circle cx="78" cy="156" r="1.5" opacity=".65" />
        <circle cx="88" cy="124" r="1.2" opacity=".9" />
        <circle cx="96" cy="78" r="1" opacity=".5" />
        <circle cx="104" cy="176" r="1.4" opacity=".4" />
        <circle cx="114" cy="132" r="1.2" opacity=".75" />
        <circle cx="124" cy="96" r="1.3" opacity=".6" />
        <circle cx="134" cy="150" r="1.1" opacity=".85" />
        <circle cx="146" cy="118" r="1.2" opacity=".7" />
        <circle cx="158" cy="138" r="1.1" opacity=".55" />
        <circle cx="170" cy="108" r="1.3" opacity=".8" />
        <circle cx="184" cy="128" r="1" opacity=".5" />
        <circle cx="198" cy="116" r="1.2" opacity=".65" />
        <circle cx="214" cy="122" r="1.1" opacity=".45" />
        <circle cx="230" cy="114" r="1" opacity=".4" />
      </g>
      <line x1="24" y1="110" x2="776" y2="110" stroke="currentColor" strokeWidth="2" />
      <line x1="248" y1="62" x2="248" y2="158" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
