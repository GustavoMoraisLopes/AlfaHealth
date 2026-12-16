import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AreaIcon, { areaClass } from '../components/AreaIcon.jsx';
import './PublicPages.css';

const resources = [
  {
    id: 'ansiedade-testes',
    type: 'Workshop',
    area: 'Saúde Mental',
    title: 'Gerir a ansiedade nos testes',
    description: 'Percebe o que pode causar ansiedade e conhece estratégias simples para lidar com ela.',
  },
  {
    id: 'alimentacao-equilibrada',
    type: 'Webinar',
    area: 'Alimentação Saudável',
    title: 'Alimentação equilibrada no dia a dia',
    description: 'Uma introdução prática à Roda dos Alimentos e a escolhas equilibradas.',
  },
  {
    id: 'sono-aprendizagem',
    type: 'Workshop',
    area: 'Sono',
    title: 'Dormir bem para aprender melhor',
    description: 'Explora a relação entre o sono, a memória e a aprendizagem.',
  },
];

const healthAreas = [
  {
    title: 'Saúde Mental',
    description: 'Emoções, stress e onde pedir ajuda.',
    subtitle: 'Cuidar da cabeça também é saúde',
  },
  {
    title: 'Alimentação Saudável',
    description: 'Refeições equilibradas, hidratação e rótulos.',
    subtitle: 'Comer bem sem complicar',
  },
  {
    title: 'Sono',
    description: 'Rotinas de sono e o efeito dos ecrãs.',
    subtitle: 'Dormir bem para render mais',
  },
];

const newsItems = [
  {
    category: 'Alimentação Saudável',
    title: 'Semana da alimentação saudável',
    summary: 'Atividades e desafios para explorar escolhas alimentares equilibradas.',
    date: '16 out 2026',
    dateTime: '2026-10-16',
  },
  {
    category: 'Saúde Mental',
    title: 'Novo workshop sobre ansiedade nos testes',
    summary: 'Uma sessão para conhecer melhor a ansiedade e experimentar estratégias para lidar com os testes.',
    date: '1 out 2026',
    dateTime: '2026-10-01',
  },
  {
    category: 'Saúde Mental',
    title: 'ALFAS chega às escolas do Porto',
    summary: 'A plataforma começa a ser usada em turmas do 3.º ciclo e do ensino secundário.',
    date: '20 set 2026',
    dateTime: '2026-09-20',
  },
];

const activities = [
  {
    type: 'Webinar',
    title: 'Conversa aberta: stress e exames',
    description: 'Uma sessão de perguntas e respostas sobre o stress em época de exames.',
    area: 'Saúde Mental',
    date: createSeedActivityDate(10, 15),
  },
  {
    type: 'Workshop',
    title: 'Desafio do pequeno-almoço',
    description: 'Uma atividade para observar os hábitos de pequeno-almoço ao longo da semana.',
    area: 'Alimentação Saudável',
    date: createSeedActivityDate(25, 9),
  },
];

const activityFilters = [
  { label: 'Todas as atividades', value: 'all' },
  { label: 'Webinars', value: 'Webinar' },
  { label: 'Workshops', value: 'Workshop' },
];

function PageIntro({ eyebrow, title, description }) {
  return (
    <header className="public-intro container">
      <p className="eyebrow"><span className="eyebrow__dot" /> {eyebrow}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function ExploreLinks() {
  return (
    <section className="public-crosslinks container" aria-labelledby="explore-more-title">
      <div>
        <p className="eyebrow">Continua a explorar</p>
        <h2 id="explore-more-title">Mais para descobrir na ALFAS</h2>
      </div>
      <nav aria-label="Outras páginas públicas">
        <Link to="/explorar">Explorar conteúdos</Link>
        <Link to="/noticias">Notícias</Link>
        <Link to="/agenda">Agenda</Link>
      </nav>
    </section>
  );
}

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-PT');
}

function createSeedActivityDate(daysFromToday, hour) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function formatActivityDate(date) {
  return new Intl.DateTimeFormat('pt-PT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function HealthAreasPage() {
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();
  const requestedArea = searchParams.get('area');
  const requestedAreaIsValid = healthAreas.some((area) => area.title === requestedArea);
  const [selectedArea, setSelectedArea] = useState(
    requestedAreaIsValid ? requestedArea : 'Todas as áreas',
  );

  useEffect(() => {
    if (requestedAreaIsValid) setSelectedArea(requestedArea);
  }, [requestedArea, requestedAreaIsValid]);

  const visibleResources = useMemo(() => {
    const query = normalizeText(search.trim());

    return resources.filter((resource) => {
      const matchesArea = selectedArea === 'Todas as áreas' || resource.area === selectedArea;
      const searchableText = normalizeText(
        `${resource.title} ${resource.description} ${resource.area} ${resource.type}`,
      );
      return matchesArea && (!query || searchableText.includes(query));
    });
  }, [search, selectedArea]);

  return (
    <>
      <PageIntro
        eyebrow="Descobrir"
        title="Explorar conteúdos"
        description="Encontra recursos e atividades por tema ou pesquisa uma palavra-chave."
      />
      <section className="public-section container" aria-label="Explorar recursos por área de saúde">
        <div className="explore-highlight">
          <div>
            <p className="eyebrow eyebrow--light"><span className="eyebrow__dot" /> Destaque da semana</p>
            <h2>Descobre o destaque desta semana</h2>
            <p>Conteúdo selecionado pela equipa ALFAS para explorares agora.</p>
            <Link
              className="explore-highlight__link"
              to="/explorar#recurso-ansiedade-testes"
              onClick={() => {
                setSearch('');
                setSelectedArea('Todas as áreas');
              }}
            >
              Ver destaque <span aria-hidden="true">→</span>
            </Link>
          </div>
          <span className="explore-highlight__mark" aria-hidden="true">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
              strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8L8 13.5l-4.3-4 5.8-.7Z" />
            </svg>
          </span>
        </div>

        <div className="explore-toolbar">
          <div className="form-field explore-search">
            <label htmlFor="resource-search">Pesquisar</label>
            <input
              className="form-field__control"
              id="resource-search"
              type="search"
              placeholder="Pesquisar por tema ou palavra-chave"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="form-field explore-area-filter">
            <label htmlFor="health-area-filter">Área de saúde</label>
            <select
              className="form-field__control"
              id="health-area-filter"
              value={selectedArea}
              onChange={(event) => setSelectedArea(event.target.value)}
            >
              <option>Todas as áreas</option>
              {healthAreas.map((area) => <option key={area.title}>{area.title}</option>)}
            </select>
          </div>
        </div>

        <div className="explore-results-heading" id="lista-recursos">
          <div>
            <p className="eyebrow">Recursos</p>
            <h2>Aprende ao teu ritmo</h2>
          </div>
          <p aria-live="polite">
            {visibleResources.length} {visibleResources.length === 1 ? 'recurso' : 'recursos'}
          </p>
        </div>

        {visibleResources.length > 0 ? (
          <div className="resource-grid">
            {visibleResources.map((resource) => (
              <article className="resource-card" id={`recurso-${resource.id}`} key={resource.id}>
                <div className={`resource-card__art ${areaClass(resource.area)}`} aria-hidden="true">
                  <span><AreaIcon area={resource.area} size={30} /></span>
                </div>
                <div className="resource-card__body">
                  <div className="resource-card__labels">
                    <span>{resource.type}</span>
                    <span className={`area-chip ${areaClass(resource.area)}`}>
                      <AreaIcon area={resource.area} size={14} />
                      {resource.area}
                    </span>
                  </div>
                  <h3>{resource.title}</h3>
                  <p>{resource.description}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="public-empty" role="status">
            <h3>Não encontrámos recursos</h3>
            <p>Experimenta outra palavra ou escolhe uma área diferente.</p>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedArea('Todas as áreas');
              }}
            >
              Limpar pesquisa e filtros
            </button>
          </div>
        )}

        <div className="area-summary" aria-labelledby="health-area-title">
          <div className="area-summary__heading">
            <div>
              <p className="eyebrow">Temas da plataforma</p>
              <h2 id="health-area-title">Áreas de saúde</h2>
            </div>
            <p>Escolhe uma área para filtrar os recursos.</p>
          </div>
          <div className="area-summary__list">
            {healthAreas.map((area) => (
              <button
                className={`area-summary__item ${areaClass(area.title)}${selectedArea === area.title ? ' is-selected' : ''}`}
                type="button"
                key={area.title}
                aria-pressed={selectedArea === area.title}
                onClick={() => {
                  setSelectedArea(selectedArea === area.title ? 'Todas as áreas' : area.title);
                  setSearch('');
                }}
              >
                <span className="area-summary__orb" aria-hidden="true"><AreaIcon area={area.title} size={22} /></span>
                <span className="area-summary__copy">
                  <strong>{area.title}</strong>
                  <span>{area.subtitle}</span>
                  <span>{area.description}</span>
                </span>
                <span className="area-summary__arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <ExploreLinks />
    </>
  );
}

export function NewsPage() {
  const [featured, ...moreNews] = newsItems;

  return (
    <>
      <PageIntro
        eyebrow="Novidades"
        title="Notícias"
        description="Artigos e atualizações sobre temas de saúde e literacia."
      />
      <section className="public-section container" aria-label="Notícias e artigos">
        <article className={`news-feature ${areaClass(featured.category)}`}>
          <div className="news-feature__art" aria-hidden="true">
            <span><AreaIcon area={featured.category} size={44} /></span>
          </div>
          <div className="news-feature__copy">
            <p className="eyebrow">Destaque <span aria-hidden="true">·</span> {featured.category}</p>
            <h2>{featured.title}</h2>
            <p>{featured.summary}</p>
            <time dateTime={featured.dateTime}>{featured.date}</time>
          </div>
        </article>
        <div className="news-list-heading">
          <div>
            <p className="eyebrow">Atualizações</p>
            <h2>Mais notícias</h2>
          </div>
          <span>{moreNews.length} artigos</span>
        </div>
        <div className="news-grid">
          {moreNews.map((item) => (
            <article className={`news-card ${areaClass(item.category)}`} key={item.title}>
              <span className="news-card__art" aria-hidden="true"><AreaIcon area={item.category} size={40} /></span>
              <p className="eyebrow news-card__area">{item.category}</p>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              <time dateTime={item.dateTime}>{item.date}</time>
            </article>
          ))}
        </div>
      </section>
      <ExploreLinks />
    </>
  );
}

export function AgendaPage() {
  const [selectedType, setSelectedType] = useState('all');
  const visibleActivities = activities.filter((activity) => (
    selectedType === 'all' || activity.type === selectedType
  ));

  return (
    <>
      <PageIntro
        eyebrow="Participa"
        title="Agenda de webinars e workshops"
        description="Consulta as atividades da ALFAS e vê quando acontecem."
      />
      <section className="public-section container" aria-label="Atividades disponíveis">
        <div className="agenda-toolbar">
          <div className="agenda-filters" role="group" aria-label="Filtrar atividades por tipo">
            {activityFilters.map((filter) => (
              <button
                className={`agenda-filter${selectedType === filter.value ? ' is-selected' : ''}`}
                type="button"
                key={filter.value}
                aria-pressed={selectedType === filter.value}
                onClick={() => setSelectedType(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="agenda-count" aria-live="polite">
            {visibleActivities.length} {visibleActivities.length === 1 ? 'atividade' : 'atividades'}
          </span>
        </div>
        <div className="agenda-content">
          <aside className="agenda-calendar" aria-label="Informação sobre as datas">
            <p className="eyebrow">Calendário</p>
            <h2>Próximas datas</h2>
            <div className="agenda-calendar__symbol" aria-hidden="true">
              <svg viewBox="0 0 64 64" focusable="false">
                <rect x="9" y="13" width="46" height="42" rx="3" />
                <path d="M9 25h46M21 8v11M43 8v11M19 33h5M30 33h5M41 33h5M19 43h5M30 43h5" />
              </svg>
            </div>
            <p>As datas e horários previstos estão indicados em cada atividade.</p>
          </aside>
          <div className="agenda-list" aria-live="polite">
            <h2>Próximas atividades</h2>
            {visibleActivities.map((activity) => (
              <article className="activity-card" key={activity.title}>
                <span className={`activity-card__type activity-card__type--${activity.type.toLowerCase()}`}>
                  {activity.type}
                </span>
                <div className="activity-card__details">
                  <h3>{activity.title}</h3>
                  <p>{activity.description}</p>
                  <p className="activity-card__meta">
                    <time dateTime={activity.date.toISOString()}>{formatActivityDate(activity.date)}</time>
                    <span aria-hidden="true"> · </span>
                    <span className={`area-chip ${areaClass(activity.area)}`}>
                      <AreaIcon area={activity.area} size={14} />
                      {activity.area}
                    </span>
                  </p>
                </div>
                <Link
                  to={`/explorar?area=${encodeURIComponent(activity.area)}`}
                  aria-label={`Explorar recursos sobre ${activity.area}`}
                >
                  Ver tema <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
            {visibleActivities.length === 0 && (
              <p className="agenda-empty">Não há atividades deste tipo neste momento.</p>
            )}
          </div>
        </div>
      </section>
      <ExploreLinks />
    </>
  );
}
