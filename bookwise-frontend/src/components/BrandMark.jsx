/** The Bookoleaf mark: an open book whose right-hand page is a leaf. */
export default function BrandMark({ size = 22 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
      <path d="M15 27V12.500C15 10 13 9 10.500 9H4v14.500h6.500C13 23.500 15 24.500 15 27Z" fill="currentColor" />
      <path d="M17 27C16.500 16 19 8 29 4.500 30.500 15 28 23.500 17 27Z" fill="var(--mark-leaf, #b9dc7a)" />
      <path d="M17.800 24.500C19.500 18.500 22 14 25.500 10" stroke="var(--mark-vein, #1f6b45)" strokeWidth="1.400" strokeLinecap="round" />
    </svg>
  );
}
