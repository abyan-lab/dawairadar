export function DawaiRadarLogo({ size = 32 }: { size?: number }) {
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
    <path fill="#0F172A" d="M4 11 11 4h13l4 4v6h-3V9.3L22.7 7H12.2L7 12.2V22l3 3h5v3H8.8L4 23.2ZM28 18v4.8L22.8 28H19v-3h2.6l3.4-3.4V18Z"/>
    <path fill="none" stroke="#047857" strokeWidth="2.7" strokeLinecap="square" strokeLinejoin="miter" d="M9.5 17h4l3.4-5.4 3.1 8.2 2-3.2H27"/>
    <path fill="#047857" d="M11 10h3v3h-3zM18.5 22h2.5v2.5h-2.5z"/>
  </svg>;
}
