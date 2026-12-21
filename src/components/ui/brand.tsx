import { ScanIcon } from './icons'

/** The teal scan logo tile from the mock-ups. */
export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <span
      className="bg-accent text-on-accent flex flex-none items-center justify-center rounded-[10px]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <ScanIcon size={Math.round(size * 0.56)} />
    </span>
  )
}
