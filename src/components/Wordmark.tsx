const T1T_PATH =
  "M77.92 175V66.39H35V35H160.48V66.39H117.55V175H77.92ZM196.43 175V49.1L213.47 65.7H170.39V35H236.06V175H196.43ZM293.92 175V66.39H251V35H376.48V66.39H333.55V175H293.92Z"

type WordmarkProps = {
  size?: "header" | "hero"
}

export function Wordmark({ size = "header" }: WordmarkProps) {
  return (
    <span className={`mark mark-${size}`}>
      <svg viewBox="35 35 341.48 140" role="img" aria-label="T1T">
        <path d={T1T_PATH} fill="currentColor" />
      </svg>
      <span className="mark-music">MUSIC</span>
    </span>
  )
}
