const learningSteps = [
  {
    number: '01',
    eyebrow: 'EXPLORAR',
    title: 'Recursos educativos',
    description: 'Descobre conteúdos e materiais sobre temas importantes para a tua saúde.',
    icon: '↗',
  },
  {
    number: '02',
    eyebrow: 'APRENDER',
    title: 'Aprendizagem guiada',
    description: 'Avança por atividades que te ajudam a consolidar o que aprendeste.',
    icon: '◎',
  },
  {
    number: '03',
    eyebrow: 'ACOMPANHAR',
    title: 'O teu progresso',
    description: 'Acompanha a tua evolução e celebra cada etapa do teu percurso.',
    icon: '♡',
  },
];

function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? ' brand--compact' : ''}`} href="#inicio" aria-label="ALFAS — início">
      <span className="brand__mark" aria-hidden="true">A</span>
      <span className="brand__name">ALFAS</span>
    </a>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="main-nav" aria-label="Navegação principal">
          <a href="#recursos">Recursos</a>
          <a href="#percurso">Percurso</a>
          <a href="#sobre">Sobre a ALFAS</a>
        </nav>
        <a className="header-cta" href="#recursos">
          Explorar a plataforma <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="inicio">
      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow"><span className="eyebrow__dot" /> Literacia em saúde para jovens</p>
          <h1>Conhecimento<br />para cuidar melhor<br />de ti.</h1>
          <p className="hero__description">
            Explora temas de saúde, aprende ao teu ritmo e descobre como pequenas escolhas podem fazer a diferença.
          </p>
          <a className="button button--primary" href="#recursos">
            Explorar recursos <span aria-hidden="true">↗</span>
          </a>
          <a className="hero__scroll" href="#percurso">
            <span aria-hidden="true" /> Deslizar para descobrir
          </a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-art__orbit hero-art__orbit--outer" />
          <div className="hero-art__orbit hero-art__orbit--middle" />
          <div className="hero-art__orbit hero-art__orbit--inner" />
          <span className="hero-art__spark">✳</span>
          <div className="hero-note">
            <p className="eyebrow">O teu espaço de aprendizagem</p>
            <h2>Curiosidade hoje.<br />Mais confiança amanhã.</h2>
            <p>Um lugar para descobrir informação de saúde clara e transformar conhecimento em escolhas conscientes.</p>
          </div>
          <p className="hero-art__caption">Curiosidade · Cuidado · Crescimento</p>
        </div>
      </div>
    </section>
  );
}

function LearningPath() {
  return (
    <section className="section learning" id="percurso">
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow__dot" /> Feita para aprender</p>
            <h2>O teu próximo passo<br />começa aqui.</h2>
          </div>
          <p className="section-heading__description">
            Encontra diferentes formas de aprender sobre saúde — com conteúdos pensados para acompanhar o teu percurso.
          </p>
        </div>
        <div className="learning-grid" id="recursos">
          {learningSteps.map((step) => (
            <article className="learning-card" key={step.number}>
              <span className="learning-card__number">{step.number}</span>
              <span className="learning-card__arrow" aria-hidden="true">{step.icon}</span>
              <div className="learning-card__icon" aria-hidden="true">
                <span>{step.icon}</span>
              </div>
              <p className="eyebrow">{step.eyebrow}</p>
              <h3>{step.title}</h3>
              <p className="learning-card__description">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="about" id="sobre">
      <div className="container about__inner">
        <div>
          <p className="eyebrow eyebrow--light"><span className="eyebrow__dot" /> A saúde também se aprende</p>
          <h2>Informação clara.<br />Escolhas com confiança.</h2>
          <p className="about__description">
            A ALFAS aproxima os jovens de informação e recursos de saúde, num espaço pensado para aprender, explorar e crescer.
          </p>
          <a className="text-link" href="#recursos">Conhecer os recursos <span aria-hidden="true">→</span></a>
        </div>
        <div className="about__seal" aria-label="ALFAS: aprender, cuidar, crescer">
          <span>ALFAS</span>
          <small>Aprender · Cuidar · Crescer</small>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <Brand compact />
        <p>© 2026 ALFAS · Literacia em Saúde para Jovens</p>
        <a href="#inicio">Voltar ao topo <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
      <Header />
      <main id="conteudo">
        <Hero />
        <LearningPath />
        <About />
      </main>
      <Footer />
    </>
  );
}