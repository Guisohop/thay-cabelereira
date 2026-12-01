// Desenhos simples usados enquanto o produto ainda não tem foto (tons de preto e ouro).
const BODY = '#1f1810'
const BODY_LINE = '#3a2d1b'
const LID = '#d8b25c'
const LID_DEEP = '#8f6b24'
const LABEL = '#f6f0e4'

function Label({ y }) {
  return (
    <>
      <rect x="36" y={y} width="48" height="26" rx="2" fill={LABEL} />
      <rect x="42" y={y + 7} width="36" height="3" fill={BODY} />
      <rect x="48" y={y + 14} width="24" height="2.5" fill={LID_DEEP} />
    </>
  )
}

export default function ProductArt({ kind = 'tin' }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="106" rx="38" ry="6" fill={BODY} opacity=".14" />
      {kind === 'bottle' && (
        <>
          <rect x="40" y="8" width="40" height="14" rx="3" fill={LID} />
          <rect x="49" y="22" width="22" height="10" fill={BODY_LINE} />
          <rect x="30" y="32" width="60" height="72" rx="10" fill={BODY} />
          <Label y={56} />
        </>
      )}
      {kind === 'dropper' && (
        <>
          <rect x="49" y="4" width="22" height="24" rx="10" fill={LID} />
          <rect x="43" y="28" width="34" height="10" rx="2" fill={BODY_LINE} />
          <path d="M38 42q0-4 4-4h36q4 0 4 4v58q0 6-6 6H44q-6 0-6-6z" fill={BODY} />
          <Label y={58} />
        </>
      )}
      {kind === 'tin' && (
        <>
          <path d="M18 56v36c0 6 19 10 42 10s42-4 42-10V56z" fill={BODY} />
          <ellipse cx="60" cy="56" rx="42" ry="9" fill={BODY_LINE} />
          <ellipse cx="60" cy="51" rx="42" ry="9" fill={LID} />
          <ellipse cx="60" cy="49" rx="31" ry="5.5" fill={LID_DEEP} />
          <Label y={68} />
        </>
      )}
    </svg>
  )
}
