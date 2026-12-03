/** Marca da HR Imóveis. Herda a cor do texto ao redor. */
export default function SiteLogo() {
  return (
    <>
      <svg viewBox="0 0 200 200" fill="none" aria-hidden="true">
        <circle cx="96" cy="104" r="82" stroke="currentColor" strokeWidth="5" />
        <text
          x="96"
          y="140"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Kanit"
          fontWeight="200"
          fontSize="104"
          letterSpacing="2"
        >
          hr
        </text>
        <circle cx="180" cy="30" r="15" stroke="currentColor" strokeWidth="3" />
        <text x="180" y="37" textAnchor="middle" fill="currentColor" fontFamily="Kanit" fontWeight="300" fontSize="17">
          R
        </text>
      </svg>
      <span>Imóveis</span>
    </>
  );
}
