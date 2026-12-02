"use client"

import { useState, type FormEvent } from "react"

const MAIL = "info@fotomek.de"

function mailtoHref(name: string, email: string, message: string) {
  const who = name.trim() || "Ohne Namen"
  const lines = [message.trim(), "", `— ${who}`]
  if (email.trim()) lines.push(email.trim())
  const subject = encodeURIComponent("Fanpost an T1T MUSIC")
  const body = encodeURIComponent(lines.join("\n"))
  return `mailto:${MAIL}?subject=${subject}&body=${body}`
}

export function FanMail() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const text = message.trim()
    if (!text) {
      setError("Bitte eine Nachricht schreiben.")
      return
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Die E-Mail-Adresse sieht nicht gültig aus.")
      return
    }
    setError(null)
    window.location.href = mailtoHref(name, email, text)
  }

  return (
    <section className="section" id="fanpost" aria-labelledby="fanpost-title">
      <h2 id="fanpost-title" className="label">
        Fanpost
      </h2>
      <p className="sub">Eine Nachricht an T1T MUSIC. Es wird nichts gespeichert.</p>
      <form className="mail" onSubmit={onSubmit}>
        <label className="field">
          <span>Name, optional</span>
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
        </label>
        <label className="field">
          <span>E-Mail, optional</span>
          <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" />
        </label>
        <label className="field">
          <span>Nachricht</span>
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} required rows={5} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="solid" type="submit">
          Nachricht senden
        </button>
        <p className="hint">Öffnet das E-Mail-Programm an {MAIL}.</p>
      </form>
    </section>
  )
}
