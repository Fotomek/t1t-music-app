import Image from "next/image"

type WordmarkProps = {
  size?: "header" | "hero"
}

export function Wordmark({ size = "header" }: WordmarkProps) {
  return (
    <Image
      className={`mark mark-${size}`}
      src="/brand/t1t-core-music-logo.jpg"
      alt="T1T CORE MUSIC"
      width={1246}
      height={712}
      priority={size === "hero"}
    />
  )
}
