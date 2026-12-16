// Cor e ícone de cada área de saúde. As cores estão em styles.css (.area--<slug>).
const AREAS = {
  'Saúde Mental': 'mental',
  'Alimentação Saudável': 'alimentacao',
  Sono: 'sono',
};

export function areaSlug(area) {
  return AREAS[area] ?? 'geral';
}

// Classe que define --area-ink e --area-soft para a área.
export function areaClass(area) {
  return `area--${areaSlug(area)}`;
}

const PATHS = {
  // cérebro: dois hemisférios com algumas dobras
  mental: (
    <>
      <path d="M12 5C11.2 3.8 9.2 3.5 8 4.6 6.4 4.3 5 5.6 5.2 7.2 3.9 7.8 3.4 9.5 4.2 10.7 3.1 11.6 3.1 13.4 4.3 14.3 3.9 15.9 5.1 17.4 6.7 17.3 7.2 18.9 9 19.8 10.5 19 11 19.7 11.5 20 12 20" />
      <path d="M12 5C12.8 3.8 14.8 3.5 16 4.6 17.6 4.3 19 5.6 18.8 7.2 20.1 7.8 20.6 9.5 19.8 10.7 20.9 11.6 20.9 13.4 19.7 14.3 20.1 15.9 18.9 17.4 17.3 17.3 16.8 18.9 15 19.8 13.5 19 13 19.7 12.5 20 12 20" />
      <path d="M12 5v15M8.3 8.6c1.3-.2 2.3.6 2.4 1.8M15.7 8.6c-1.3-.2-2.3.6-2.4 1.8M5.6 12.4c1.3-.4 2.6.2 3 1.4M18.4 12.4c-1.3-.4-2.6.2-3 1.4" />
    </>
  ),
  // maçã com folha
  alimentacao: (
    <>
      <path d="M12 7.6C10.4 6.4 7.4 6.3 5.9 8.4 4.2 10.8 5.1 15.6 7.8 18.4 9 19.6 10.3 19.7 12 18.9 13.7 19.7 15 19.6 16.2 18.4 18.9 15.6 19.8 10.8 18.1 8.4 16.6 6.3 13.6 6.4 12 7.6Z" />
      <path d="M12 7.6c-.1-1.6.3-3 1.3-4" />
      <path d="M13.3 5.6c1-1.5 2.9-2 4.3-1.6-.3 1.6-2.1 2.6-4.3 1.6Z" />
    </>
  ),
  // lua com duas estrelas
  sono: (
    <>
      <path d="M11.5 4.5a6.5 6.5 0 0 0 8 8A8 8 0 1 1 11.5 4.5Z" />
      <path d="M17 3v3M15.5 4.5h3M20.5 8.2v1.6M19.7 9h1.6" />
    </>
  ),
  // coração, para áreas sem ícone próprio
  geral: (
    <path d="M12 19C7 15.5 4 12.8 4 9.6 4 7.4 5.7 5.8 7.7 5.8c1.6 0 2.9.9 4.3 2.6 1.4-1.7 2.7-2.6 4.3-2.6 2 0 3.7 1.6 3.7 3.8 0 3.2-3 5.9-8 9.4Z" />
  ),
};

export default function AreaIcon({ area, size = 24, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[areaSlug(area)]}
    </svg>
  );
}
