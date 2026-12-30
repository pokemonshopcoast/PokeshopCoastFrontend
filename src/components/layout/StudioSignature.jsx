/** Firma del estudio, última línea del pie. El conejo es su logo oficial. */
export default function StudioSignature() {
  return (
    <a
      href="https://blackrabbit.com.ar"
      target="_blank"
      rel="noopener"
      lang="en"
      className="group inline-flex min-h-[44px] items-center gap-2.5 px-2 text-[13px] text-coast-gray transition-colors hover:text-coast-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coast-ink md:-ml-2"
    >
      <svg viewBox="0 0 318 432" fill="currentColor" aria-hidden="true" focusable="false" className="h-[22px] w-auto shrink-0 text-coast-ink">
        <path d="M90 204C36 162 6 84 36 9C90 42 120 120 117 198L90 204Z" />
        <path d="M138 198C135 132 153 78 192 42C219 96 210 162 168 207L138 198Z" />
        <path d="M204 36C252 24 297 54 309 114C270 123 231 96 204 36Z" />
        <path d="M129 216C210 216 252 270 240 330C231 378 180 423 129 423C78 423 27 378 18 330C6 270 48 216 129 216ZM149.136 353.03C147.763 352.667 146.266 352.736 144.955 353.222C143.644 353.708 142.617 354.574 142.088 355.642C139.411 362.48 134.652 364.839 129 364.839C123.348 364.839 118.589 362.48 115.912 355.642C115.383 354.574 114.356 353.708 113.045 353.222C111.734 352.736 110.237 352.667 108.864 353.03C107.491 353.393 106.346 354.16 105.665 355.172C104.984 356.184 104.818 357.366 105.203 358.472C109.665 370.498 119.481 373.8 129 373.8C138.519 373.8 148.335 370.498 152.797 358.472C153.182 357.366 153.016 356.184 152.335 355.172C151.654 354.16 150.509 353.393 149.136 353.03ZM86 293C76.059 293 68 301.059 68 311C68 320.941 76.059 329 86 329C95.941 329 104 320.941 104 311C104 301.059 95.941 293 86 293ZM171 293C161.059 293 153 301.059 153 311C153 320.941 161.059 329 171 329C180.941 329 189 320.941 189 311C189 301.059 180.941 293 171 293Z" />
      </svg>
      <span>
        Powered by <strong className="font-semibold text-coast-ink underline-offset-4 group-hover:underline">Black Rabbit</strong>
      </span>
    </a>
  );
}
