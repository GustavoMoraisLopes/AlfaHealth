import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AreaIcon, { areaClass } from '../components/AreaIcon.jsx';
import './PublicPages.css';

const healthAreas = ['Saúde Mental', 'Alimentação Saudável', 'Sono'];

const resources = [
  {
    id: 'ansiedade-testes',
    type: 'Workshop',
    area: 'Saúde Mental',
    title: 'Gerir a ansiedade nos testes',
    description: 'Perceber a ansiedade e aprender técnicas simples para a controlar.',
    levels: 3,
    progress: 'Concluído · 100%',
  },
  {
    id: 'alimentacao-equilibrada',
    type: 'Webinar',
    area: 'Alimentação Saudável',
    title: 'Alimentação equilibrada no dia a dia',
    description: 'Como montar refeições equilibradas com a Roda dos Alimentos.',
    levels: 2,
    progress: 'Concluído · 100%',
  },
  {
    id: 'sono-aprendizagem',
    type: 'Workshop',
    area: 'Sono',
    title: 'Dormir bem para aprender melhor',
    description: 'A relação entre o sono, a memória e os resultados escolares.',
    levels: 3,
    progress: 'Diagnóstico por fazer',
  },
];

const libraryItems = [
  { title: '5 sinais de que precisas de uma pausa', type: 'Artigo', area: 'Saúde Mental' },
  { title: 'Como ler um rótulo alimentar', type: 'Vídeo', area: 'Alimentação Saudável' },
  { title: 'Rotina de sono numa imagem', type: 'Infografia', area: 'Sono' },
];

const newsItems = [
  {
    category: 'Alimentação Saudável',
    title: 'Semana da alimentação saudável',
    summary: 'Atividades e desafios para toda a semana.',
    date: '16 out. 2026',
    dateTime: '2026-10-16',
    author: 'Paulo Vieira',
  },
  {
    category: 'Saúde Mental',
    title: 'Novo workshop sobre ansiedade nos testes',
    summary: 'Já estão abertas as inscrições para o novo workshop.',
    date: '1 out. 2026',
    dateTime: '2026-10-01',
    author: 'Paulo Vieira',
  },
  {
    category: 'Saúde Mental',
    title: 'ALFAS chega às escolas do Porto',
    summary: 'A plataforma começa a ser usada em turmas do 3.º ciclo e do secundário.',
    date: '20 set. 2026',
    dateTime: '2026-09-20',
    author: 'Paulo Vieira',
  },
];

const newsFilters = [
  { label: 'Todas', value: 'Todas' },
  { label: 'Saúde Mental', value: 'Saúde Mental' },
  { label: 'Alimentação', value: 'Alimentação Saudável' },
  { label: 'Sono', value: 'Sono' },
];

function PageIntro({ eyebrow, title, description, children }) {
  return (
    <header className="public-intro container">
      <div>
        {eyebrow && <p className="eyebrow"><span className="eyebrow__dot" /> {eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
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

const activities = [
  {
    id: 'abertura-alfas',
    type: 'Evento',
    title: 'Sessão de abertura ALFAS',
    description: 'Apresentação da plataforma aos alunos.',
    area: 'Saúde Mental',
    date: new Date('2026-11-20T15:00:00'),
    detail: 'Sessão de apresentação',
    past: true,
  },
  {
    id: 'stress-exames',
    type: 'Webinar',
    title: 'Conversa aberta: stress e exames',
    description: 'Sessão de perguntas com uma psicóloga.',
    area: 'Saúde Mental',
    date: createSeedActivityDate(10, 15),
    detail: 'Online',
  },
  {
    id: 'pequeno-almoco',
    type: 'Workshop',
    title: 'Desafio do pequeno-almoço',
    description: 'Uma semana a registar o pequeno-almoço.',
    area: 'Alimentação Saudável',
    date: createSeedActivityDate(25, 9),
    detail: 'Durante uma semana',
  },
];

function formatMonth(date) {
  return new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(date);
}

function formatDay(date) {
  return new Intl.DateTimeFormat('pt-PT', { weekday: 'short' }).format(date).replace('.', '').toUpperCase();
}

function createCalendarFile(activity) {
  const end = new Date(activity.date.getTime() + 60 * 60 * 1000);
  const toUtc = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ALFAS//Agenda//PT',
    'BEGIN:VEVENT',
    `UID:${activity.id}@alfas.local`,
    `DTSTAMP:${toUtc(new Date())}`,
    `DTSTART:${toUtc(activity.date)}`,
    `DTEND:${toUtc(end)}`,
    `SUMMARY:${activity.title}`,
    `DESCRIPTION:${activity.description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function HealthAreasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedArea = searchParams.get('area');
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState(() => healthAreas.includes(requestedArea) ? requestedArea : 'Todas');
  const [selectedType, setSelectedType] = useState('Todos');
  const [favorites, setFavorites] = useState([]);

  const visibleResources = useMemo(() => {
    const query = normalizeText(search.trim());
    return resources.filter((resource) => {
      const matchesArea = selectedArea === 'Todas' || resource.area === selectedArea;
      const matchesType = selectedType === 'Todos' || resource.type === selectedType;
      const searchable = normalizeText(`${resource.title} ${resource.description} ${resource.area} ${resource.type}`);
      return matchesArea && matchesType && (!query || searchable.includes(query));
    });
  }, [search, selectedArea, selectedType]);

  function toggleFavorite(id) {
    setFavorites((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function chooseArea(area) {
    setSelectedArea(area);
    const next = new URLSearchParams(searchParams);
    if (area === 'Todas') next.delete('area');
    else next.set('area', area);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearch('');
    setSelectedArea('Todas');
    setSelectedType('Todos');
    setSearchParams({}, { replace: true });
  }

  return (
    <>
      <PageIntro
        title="Explorar"
        description="Workshops e webinars sobre saúde, para fazeres ao teu ritmo e veres o que aprendeste."
      >
        <label className="explore-search">
          <span className="visually-hidden">Pesquisar recursos, temas ou palavras</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <input
            type="search"
            placeholder="Pesquisar recursos, temas ou palavras"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </PageIntro>

      <section className="public-section container explore-page" aria-label="Recursos educativos">
        <article className="explore-feature">
          <div className="explore-feature__copy">
            <p className="eyebrow eyebrow--light"><span aria-hidden="true">☆</span> Destaque da semana</p>
            <h2>Dormir bem para aprender melhor</h2>
            <p>A relação entre o sono, a memória e os resultados escolares. Já estás inscrita: começa pelo diagnóstico.</p>
            <Link to="/explorar#recurso-sono-aprendizagem" className="explore-feature__button">
              Fazer o diagnóstico <span aria-hidden="true">→</span>
            </Link>
            <span className="explore-feature__meta">Workshop · Sono</span>
          </div>
          <div className={`explore-feature__art ${areaClass('Sono')}`} aria-hidden="true">
            <span><AreaIcon area="Sono" size={48} /></span>
          </div>
        </article>

        <div className="explore-filters">
          <div className="explore-area-tabs" role="group" aria-label="Filtrar por área de saúde">
            {['Todas', ...healthAreas].map((area) => (
              <button
                key={area}
                type="button"
                className={selectedArea === area ? 'is-selected' : ''}
                aria-pressed={selectedArea === area}
                onClick={() => chooseArea(area)}
              >
                {area}
              </button>
            ))}
          </div>
          <div className="explore-type-tabs" role="group" aria-label="Filtrar por tipo de recurso">
            {['Todos', 'Workshop', 'Webinar'].map((type) => (
              <button
                key={type}
                type="button"
                className={selectedType === type ? 'is-selected' : ''}
                aria-pressed={selectedType === type}
                onClick={() => setSelectedType(type)}
              >
                {type === 'Todos' ? 'Todos' : `${type}s`}
              </button>
            ))}
          </div>
        </div>

        <div className="explore-resource-grid" aria-live="polite">
          {visibleResources.map((resource) => (
            <article className={`explore-resource ${areaClass(resource.area)}`} id={`recurso-${resource.id}`} key={resource.id}>
              <div className="explore-resource__art">
                <span className="explore-resource__art-dot" />
                <span className="explore-resource__icon"><AreaIcon area={resource.area} size={25} /></span>
                <span className="explore-resource__art-dot explore-resource__art-dot--small" />
                <button
                  type="button"
                  className={`explore-resource__favorite${favorites.includes(resource.id) ? ' is-favorite' : ''}`}
                  aria-label={`${favorites.includes(resource.id) ? 'Remover' : 'Adicionar'} ${resource.title} ${favorites.includes(resource.id) ? 'dos' : 'aos'} favoritos`}
                  aria-pressed={favorites.includes(resource.id)}
                  onClick={() => toggleFavorite(resource.id)}
                >
                  {favorites.includes(resource.id) ? '★' : '☆'}
                </button>
              </div>
              <div className="explore-resource__body">
                <p className="explore-resource__eyebrow"><AreaIcon area={resource.area} size={14} /> {resource.area} <span>·</span> {resource.type}</p>
                <h2>{resource.title}</h2>
                <p>{resource.description}</p>
                <div className="explore-resource__progress">
                  <span><span aria-hidden="true">▧</span> {resource.levels} níveis</span>
                  <strong>{resource.progress}</strong>
                </div>
              </div>
            </article>
          ))}
          {visibleResources.length === 0 && (
            <div className="public-empty" role="status">
              <h2>Não encontrámos recursos</h2>
              <p>Altera a pesquisa ou escolhe outra área.</p>
              <button type="button" className="text-button" onClick={clearFilters}>
                Limpar filtros
              </button>
            </div>
          )}
        </div>

        <section className="library-preview" aria-labelledby="library-preview-title">
          <div className="library-preview__heading">
            <h2 id="library-preview-title">Da biblioteca</h2>
            <span className="library-preview__text">Pré-visualização</span>
          </div>
          <div className="library-preview__grid">
            {libraryItems.map((item) => (
              <article className="library-preview__item" key={item.title}>
                <span className={`library-preview__icon ${areaClass(item.area)}`} aria-hidden="true"><AreaIcon area={item.area} size={20} /></span>
                <span><strong>{item.title}</strong><small>{item.type} · {item.area}</small></span>
                <span aria-hidden="true">›</span>
              </article>
            ))}
          </div>
        </section>
      </section>
    </>
  );
}

export function NewsPage() {
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const visibleNews = selectedCategory === 'Todas'
    ? newsItems
    : newsItems.filter((item) => item.category === selectedCategory);
  const [featured, ...moreNews] = visibleNews;

  return (
    <>
      <PageIntro title="Notícias" description="O que há de novo na ALFAS e nas escolas.">
        <div className="news-filters" role="group" aria-label="Filtrar notícias por área">
          {newsFilters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              className={selectedCategory === filter.value ? 'is-selected' : ''}
              aria-pressed={selectedCategory === filter.value}
              onClick={() => setSelectedCategory(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </PageIntro>
      <section className="public-section container news-page" aria-label="Notícias e artigos">
        {featured ? (
          <>
            <article className={`news-feature ${areaClass(featured.category)}`}>
              <div className="news-feature__art" aria-hidden="true">
                <span><AreaIcon area={featured.category} size={45} /></span>
              </div>
              <div className="news-feature__copy">
                <p className="news-feature__meta"><AreaIcon area={featured.category} size={14} /> {featured.category} <span>{featured.date}</span> <span>{featured.author}</span></p>
                <h2>{featured.title}</h2>
                <p>{featured.summary}</p>
                <a href="#mais-noticias" className="text-link">Ler a notícia <span aria-hidden="true">→</span></a>
              </div>
            </article>
            {moreNews.length > 0 && (
              <div className="news-grid" id="mais-noticias">
                {moreNews.map((item) => (
                  <article className={`news-card ${areaClass(item.category)}`} key={item.title}>
                    <span className="news-card__art" aria-hidden="true"><AreaIcon area={item.category} size={25} /></span>
                    <div className="news-card__body">
                      <p className="news-card__meta"><AreaIcon area={item.category} size={13} /> {item.date} <span>{item.category}</span></p>
                      <h2>{item.title}</h2>
                      <p>{item.summary}</p>
                      <a href="#mais-noticias" className="text-link">Ler a notícia <span aria-hidden="true">→</span></a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="public-empty" role="status"><h2>Não há notícias nesta área.</h2><p>Escolhe outra área para ver mais atualizações.</p></div>
        )}
      </section>
    </>
  );
}

function groupByMonth(items) {
  const groups = new Map();
  for (const activity of items) {
    const key = `${activity.date.getFullYear()}-${activity.date.getMonth()}`;
    if (!groups.has(key)) groups.set(key, { title: formatMonth(activity.date), activities: [] });
    groups.get(key).activities.push(activity);
  }
  return [...groups.values()];
}

function ActivityCard({ activity }) {
  const calendar = encodeURIComponent(createCalendarFile(activity));
  const calendarHref = `data:text/calendar;charset=utf-8,${calendar}`;
  const fileName = `${activity.id}.ics`;

  return (
    <article className="agenda-event">
      <div className="agenda-event__date" aria-label={activity.date.toLocaleDateString('pt-PT')}>
        <span>{formatDay(activity.date)}</span>
        <strong>{activity.date.getDate()}</strong>
        <small>{new Intl.DateTimeFormat('pt-PT', { month: 'short' }).format(activity.date).replace('.', '')}</small>
      </div>
      <div className="agenda-event__copy">
        <p className="agenda-event__area"><AreaIcon area={activity.area} size={13} /> {activity.area}</p>
        <h3>{activity.title}</h3>
        <p>{activity.description}</p>
        <div className="agenda-event__details">
          <span><span aria-hidden="true">◷</span> {activity.date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}</span>
          <span><span aria-hidden="true">◉</span> {activity.detail}</span>
        </div>
      </div>
      <div className="agenda-event__actions">
        {activity.past ? (
          <span className="agenda-event__past">Já aconteceu</span>
        ) : (
          <Link className="agenda-event__primary" to={`/explorar?area=${encodeURIComponent(activity.area)}`}>
            Ver tema <span aria-hidden="true">→</span>
          </Link>
        )}
        <a className="agenda-event__calendar" href={calendarHref} download={fileName} aria-label={`Adicionar ${activity.title} ao calendário`}>
          <span aria-hidden="true">▦</span> Adicionar ao calendário
        </a>
      </div>
    </article>
  );
}

export function AgendaPage() {
  const [showPast, setShowPast] = useState(false);
  const visibleActivities = activities
    .filter((activity) => Boolean(activity.past) === showPast)
    .sort((a, b) => showPast ? b.date - a.date : a.date - b.date);
  const monthGroups = groupByMonth(visibleActivities);

  return (
    <>
      <PageIntro title="Agenda" description="Sessões, desafios e conversas abertas. Junta-te às que te interessam.">
        <div className="agenda-tabs" role="group" aria-label="Filtrar atividades por data">
          <button type="button" className={!showPast ? 'is-selected' : ''} aria-pressed={!showPast} onClick={() => setShowPast(false)}>
            Próximas <span>{activities.filter((activity) => !activity.past).length}</span>
          </button>
          <button type="button" className={showPast ? 'is-selected' : ''} aria-pressed={showPast} onClick={() => setShowPast(true)}>
            Já aconteceram <span>{activities.filter((activity) => activity.past).length}</span>
          </button>
        </div>
      </PageIntro>
      <section className="public-section container agenda-page" aria-live="polite">
        {monthGroups.length ? monthGroups.map((group) => (
          <section className="agenda-month" key={group.title} aria-labelledby={`agenda-${group.title.replace(/\s/g, '-')}`}>
            <h2 id={`agenda-${group.title.replace(/\s/g, '-')}`}>{group.title}</h2>
            <div className="agenda-month__events">
              {group.activities.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}
            </div>
          </section>
        )) : (
          <p className="agenda-empty">Ainda não há atividades nesta lista.</p>
        )}
      </section>
    </>
  );
}
