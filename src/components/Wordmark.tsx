import Image from "next/image"
import logo from "../../public/brand/t1t-core-music-logo.jpg"

type WordmarkProps = {
  size?: "header" | "hero"
}

export function Wordmark({ size = "header" }: WordmarkProps) {
  return (
    <Image
      className={`mark mark-${size}`}
      src={logo}
      alt="T1T CORE MUSIC"
      width={1246}
      height={712}
      priority={size === "hero"}
    />
  )
}
