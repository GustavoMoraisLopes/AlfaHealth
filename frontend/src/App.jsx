import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import RegisterPage, {
  EmailVerificationPage,
  GuardianConsentDetails,
  ParentalConsentPage,
} from './pages/RegisterPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { AgendaPage, HealthAreasPage, NewsPage } from './pages/PublicPages.jsx';
import logoUrl from './assets/alfas-logo.svg';
import AreaIcon, { areaClass, areaSlug } from './components/AreaIcon.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

const learningSteps = [
  {
    number: '01',
    eyebrow: 'EXPLORAR',
    title: 'Recursos educativos',
    description: 'Descobre conteúdos e materiais sobre temas importantes para a tua saúde.',
    icon: 'explorar',
  },
  {
    number: '02',
    eyebrow: 'APRENDER',
    title: 'Aprendizagem guiada',
    description: 'Avança por atividades que te ajudam a consolidar o que aprendeste.',
    icon: 'aprender',
  },
  {
    number: '03',
    eyebrow: 'ACOMPANHAR',
    title: 'O teu progresso',
    description: 'Acompanha a tua evolução e celebra cada etapa do teu percurso.',
    icon: 'progresso',
  },
];

// Ícones de linha dos passos do percurso (grelha de 24, como os das áreas).
const STEP_ICONS = {
  explorar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.6 8.4l-2 5.2-5.2 2 2-5.2 5.2-2Z" />
    </>
  ),
  aprender: (
    <>
      <path d="M3 6.5c3-1.2 6-.9 9 1.1 3-2 6-2.3 9-1.1V18c-3-1.2-6-.9-9 1.1-3-2-6-2.3-9-1.1Z" />
      <path d="M12 7.6v11.5" />
    </>
  ),
  progresso: (
    <>
      <path d="M4 19.5h16" />
      <path d="M6.5 15.5l4-4 3 3 5-6" />
      <path d="M15 8.5h3.5V12" />
    </>
  ),
};

function StepIcon({ name }) {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {STEP_ICONS[name]}
    </svg>
  );
}

const footerAreas = ['Saúde Mental', 'Alimentação Saudável', 'Sono'];

// Etiquetas que flutuam à volta do círculo do hero (decorativas).
const heroAreas = [
  { area: 'Saúde Mental', label: 'Saúde mental' },
  { area: 'Alimentação Saudável', label: 'Alimentação' },
  { area: 'Sono', label: 'Sono' },
];

function Brand({ compact = false }) {
  return (
    <Link className={`brand${compact ? ' brand--compact' : ''}`} to="/#inicio" aria-label="ALFAS — início">
      <img className="brand__mark" src={logoUrl} alt="" width="36" height="36" />
      <span className="brand__name">ALFAS</span>
    </Link>
  );
}

function Header({ language, onLanguageChange, showLanguageToggle }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="main-nav" aria-label="Navegação principal">
          <NavLink to="/explorar">Explorar</NavLink>
          <NavLink to="/noticias">Notícias</NavLink>
          <NavLink to="/agenda">Agenda</NavLink>
          <Link to="/#percurso">Percurso</Link>
          <Link to="/#sobre">Sobre a ALFAS</Link>
        </nav>
        <div className="header-actions">
          {showLanguageToggle && (
            <div className="login-language-toggle" aria-label="Idioma">
              <button
                type="button"
                aria-pressed={language === 'pt'}
                onClick={() => onLanguageChange('pt')}
              >
                PT
              </button>
              <button
                type="button"
                aria-pressed={language === 'en'}
                onClick={() => onLanguageChange('en')}
              >
                EN
              </button>
            </div>
          )}
          <Link className="header-actions__login" to="/login">Entrar</Link>
          <Link className="header-actions__register" to="/registo">Criar conta</Link>
        </div>
      </div>
    </header>
  );
}

function readStoredStudent() {
  try {
    const raw = localStorage.getItem('alfas_user') || sessionStorage.getItem('alfas_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function hasStoredSession() {
  try {
    return Boolean(localStorage.getItem('alfas_token') || sessionStorage.getItem('alfas_token'));
  } catch {
    return false;
  }
}

function StudentHeader() {
  const [student, setStudent] = useState(readStoredStudent);

  useEffect(() => {
    const refreshStudent = () => setStudent(readStoredStudent());
    window.addEventListener('alfas-profile-updated', refreshStudent);
    return () => window.removeEventListener('alfas-profile-updated', refreshStudent);
  }, []);

  const name = typeof student?.name === 'string' && student.name.trim()
    ? student.name.trim()
    : 'Conta';
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('pt-PT') || '').join('');
  const firstName = name.trim().split(/\s+/)[0] || 'Conta';
  const language = student?.language_code === 'en' ? 'en' : 'pt';

  return (
    <header className="student-header">
      <div className="container student-header__inner">
        <Brand />
        <nav className="student-nav" aria-label="Navegação da plataforma">
          <NavLink to="/explorar">Explorar</NavLink>
          <span aria-disabled="true">O meu percurso</span>
          <span aria-disabled="true">Biblioteca</span>
          <NavLink to="/agenda">Agenda</NavLink>
          <NavLink to="/noticias">Notícias</NavLink>
        </nav>
        <div className="student-header__account">
          <span className="student-language" aria-label={`Idioma atual: ${language === 'pt' ? 'Português' : 'English'}`}>
            <span className={language === 'pt' ? 'is-active' : 'is-inactive'}>PT</span>
            <span className={language === 'en' ? 'is-active' : 'is-inactive'}>EN</span>
          </span>
          <span className="student-notifications" aria-label="Notificações">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            <i aria-hidden="true" />
          </span>
          <span className="student-account" aria-label={`Conta de ${name}`}>
            <span className="student-account__avatar" aria-hidden="true">{initials}</span>
            <span><strong>{firstName}</strong></span>
          </span>
        </div>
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
          <Link className="button button--primary" to="/explorar">
            Explorar a plataforma <span aria-hidden="true">↗</span>
          </Link>
          <Link className="hero__scroll" to="/#percurso">
            <span aria-hidden="true" /> Deslizar para descobrir
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-art__orbit hero-art__orbit--outer" />
          <div className="hero-art__orbit hero-art__orbit--middle" />
          <div className="hero-art__orbit hero-art__orbit--inner" />
          {heroAreas.map(({ area, label }) => (
            <span className={`hero-tag hero-tag--${areaSlug(area)} ${areaClass(area)}`} key={area}>
              <span className="hero-tag__icon"><AreaIcon area={area} size={18} /></span>
              {label}
            </span>
          ))}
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
              <div className="learning-card__icon" aria-hidden="true">
                <span><StepIcon name={step.icon} /></span>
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
          <Link className="text-link" to="/explorar">Conhecer os conteúdos <span aria-hidden="true">→</span></Link>
        </div>
        <div className="about__seal" role="img" aria-label="ALFAS: aprender, cuidar, crescer">
          <img src={logoUrl} alt="" width="112" height="112" />
          <span>ALFAS</span>
          <small>Aprender · Cuidar · Crescer</small>
        </div>
      </div>
    </section>
  );
}

function Footer({ compact = false }) {
  if (compact) {
    return (
      <footer className="login-footer">
        <div className="container login-footer__inner">
          <p>© 2026 ALFAS · Literacia em Saúde para Jovens</p>
          <nav aria-label="Informação e apoio">
            <span>Privacidade</span>
            <span>Termos</span>
            <span>Ajuda</span>
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__about">
          <Brand compact />
          <p>Literacia em saúde para jovens do 7.º ao 12.º ano. Aprender, cuidar e crescer, ao teu ritmo.</p>
        </div>
        <nav className="site-footer__col" aria-label="Explorar a ALFAS">
          <p className="site-footer__title">Explorar</p>
          <Link to="/explorar">Conteúdos</Link>
          <Link to="/noticias">Notícias</Link>
          <Link to="/agenda">Agenda</Link>
        </nav>
        <nav className="site-footer__col" aria-label="Sobre a ALFAS">
          <p className="site-footer__title">A ALFAS</p>
          <Link to="/#percurso">Percurso</Link>
          <Link to="/#sobre">Sobre a ALFAS</Link>
          <Link to="/registo">Criar conta</Link>
        </nav>
        <nav className="site-footer__col" aria-label="Áreas de saúde">
          <p className="site-footer__title">Áreas de saúde</p>
          {footerAreas.map((area) => (
            <Link className={`site-footer__area ${areaClass(area)}`} to={`/explorar?area=${encodeURIComponent(area)}`} key={area}>
              <span><AreaIcon area={area} size={16} /></span>
              {area}
            </Link>
          ))}
        </nav>
      </div>
      <div className="container site-footer__bottom">
        <p>© 2026 ALFAS · Literacia em Saúde para Jovens</p>
        <Link to="/#inicio">Voltar ao topo <span aria-hidden="true">↑</span></Link>
      </div>
    </footer>
  );
}

function HomePage() {
  return (
    <>
      <Hero />
      <LearningPath />
      <About />
    </>
  );
}

function Layout() {
  const location = useLocation();
  const [language, setLanguage] = useState('pt');
  const isLoginPage = location.pathname === '/login';
  const isStudentPage = ['/explorar', '/areas-de-saude', '/noticias', '/agenda', '/perfil'].includes(location.pathname);
  const hasSession = hasStoredSession();

  useEffect(() => {
    if (!location.hash) return;

    document.getElementById(location.hash.slice(1))?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [location.pathname, location.search, location.hash]);

  return (
    <>
      <a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
      {isStudentPage && hasSession ? <StudentHeader /> : (
        <Header
          language={language}
          onLanguageChange={setLanguage}
          showLanguageToggle={isLoginPage}
        />
      )}
      <main id="conteudo">
        <Outlet context={{ language, setLanguage }} />
      </main>
      <Footer compact={isLoginPage} />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="explorar" element={<HealthAreasPage />} />
        <Route path="areas-de-saude" element={<HealthAreasPage />} />
        <Route path="noticias" element={<NewsPage />} />
        <Route path="agenda" element={<AgendaPage />} />
        <Route path="perfil" element={<ProfilePage />} />
      </Route>
      <Route path="registo" element={<RegisterPage />} />
      <Route path="registo/confirmar-email" element={<EmailVerificationPage />} />
      <Route path="registo/encarregado" element={<GuardianConsentDetails />} />
      <Route path="registo/confirmar-consentimento" element={<ParentalConsentPage />} />
    </Routes>
  );
}
