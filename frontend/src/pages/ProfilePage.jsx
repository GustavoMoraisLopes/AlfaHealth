import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, getProfileToken, updateProfile } from './profileApi.js';
import './ProfilePage.css';

const demoProfile = {
  name: 'Beatriz Sousa',
  email: 'beatriz.sousa@exemplo.pt',
  birth_date: '2010-09-03',
  gender: 'Feminino',
  schoolyear: '10.º ano',
  language_code: 'pt',
  state: 'Ativo',
  roles: ['UtilizadorRegistado'],
};

const demoBadges = [
  { title: 'Gerir a ansiedade nos testes', area: 'Saúde Mental' },
  { title: 'Alimentação equilibrada', area: 'Alimentação Saudável' },
];

const schoolYears = [7, 8, 9, 10, 11, 12].map((year) => year + '.º ano');
const genders = [
  ['Masculino', 'Masculino'],
  ['Feminino', 'Feminino'],
  ['Outro', 'Outro'],
  ['PrefiroNãoDizer', 'Prefiro não dizer'],
];

function getInitials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('pt-PT') || '').join('');
}

function formatBirthDate(value) {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium' }).format(new Date(year, month - 1, day));
}

function getAge(value) {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age;
}

function toDraft(profile) {
  return {
    name: profile.name || '',
    gender: profile.gender || '',
    schoolyear: profile.schoolyear || '',
    language_code: profile.language_code || 'pt',
  };
}

function syncStoredAccount(profile) {
  [localStorage, sessionStorage].forEach((storage) => {
    const stored = storage.getItem('alfas_user');
    if (!stored) return;
    try {
      storage.setItem('alfas_user', JSON.stringify({
        ...JSON.parse(stored),
        name: profile.name,
        schoolyear: profile.schoolyear,
        language_code: profile.language_code,
      }));
    } catch {
      storage.removeItem('alfas_user');
    }
  });
  window.dispatchEvent(new Event('alfas-profile-updated'));
}

function PanelHeading({ eyebrow, title, action, id }) {
  return (
    <div className="profile-panel__heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id}>{title}</h2>
      </div>
      {action}
    </div>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState('dados-pessoais');

  useEffect(() => {
    let active = true;
    const token = getProfileToken();
    if (!token) {
      setProfile(demoProfile);
      setDraft(toDraft(demoProfile));
      setIsDemo(true);
      setLoading(false);
      return () => { active = false; };
    }

    getProfile(token)
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setDraft(toDraft(result));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Não foi possível carregar o perfil.');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, []);

  const initials = useMemo(() => getInitials(profile?.name), [profile?.name]);
  const isMinor = getAge(profile?.birth_date) < 18;

  function startEditing() {
    setDraft(toDraft(profile));
    setError('');
    setNotice('');
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(toDraft(profile));
    setEditing(false);
    setError('');
  }

  async function saveProfile(event) {
    event.preventDefault();
    const changes = {
      name: draft.name.trim(),
      gender: draft.gender,
      schoolyear: draft.schoolyear,
      language_code: draft.language_code,
    };
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const updated = isDemo ? { ...profile, ...changes } : await updateProfile(changes);
      setProfile(updated);
      setDraft(toDraft(updated));
      if (!isDemo) syncStoredAccount(updated);
      setEditing(false);
      setNotice(isDemo ? 'Alterações guardadas nesta demonstração.' : 'Os teus dados foram atualizados.');
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível guardar as alterações.');
    } finally {
      setSaving(false);
    }
  }

  function selectTab(event, id) {
    event.preventDefault();
    setActiveTab(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (loading) {
    return <section className="profile-loading container" role="status">A carregar o teu perfil…</section>;
  }

  if (!profile) {
    return (
      <section className="profile-load-error container" role="alert">
        <h1>Não foi possível abrir o perfil</h1>
        <p>{error}</p>
        <Link className="button button--primary" to="/login">Iniciar sessão novamente</Link>
      </section>
    );
  }

  return (
    <>
      <header className="profile-intro container">
        <p className="eyebrow"><span className="eyebrow__dot" /> Área pessoal</p>
        <h1>O meu perfil</h1>
        <p>Consulta os teus dados e gere as tuas preferências.</p>
      </header>

      <section className="profile-identity container" aria-label="Resumo da conta">
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <div className="profile-identity__copy">
          <h2>{profile.name}</h2>
          <p>{profile.schoolyear || 'Conta ALFAS'} <span aria-hidden="true">·</span> {isDemo ? 'Conta ativa desde 3 set. 2026' : `Conta ${profile.state === 'Ativo' ? 'ativa' : 'inativa'}`}</p>
        </div>
        {isDemo && <span className="profile-demo-label">Exemplo de demonstração</span>}
      </section>

      <nav className="profile-tabs container" aria-label="Secções do perfil">
        <a href="#dados-pessoais" aria-current={activeTab === 'dados-pessoais' ? 'page' : undefined} onClick={(event) => selectTab(event, 'dados-pessoais')}>Dados pessoais</a>
        <a href="#badges-certificados" aria-current={activeTab === 'badges-certificados' ? 'page' : undefined} onClick={(event) => selectTab(event, 'badges-certificados')}>Badges e certificados <span>{isDemo ? '2' : '0'}</span></a>
        <a href="#privacidade" aria-current={activeTab === 'privacidade' ? 'page' : undefined} onClick={(event) => selectTab(event, 'privacidade')}>Privacidade</a>
      </nav>

      <div className="profile-page container">
        {isDemo && <p className="profile-demo-note" role="note">Estás a ver dados de exemplo. Inicia sessão para consultares e alterares a tua conta.</p>}
        {notice && <p className="profile-notice" role="status">{notice}</p>}
        {error && <p className="profile-error" role="alert">{error}</p>}

        <div className="profile-content-grid">
          <section className="profile-panel profile-panel--personal" id="dados-pessoais" aria-labelledby="profile-personal-title">
            <PanelHeading
              eyebrow="A tua conta"
              title="Dados pessoais"
              id="profile-personal-title"
              action={!editing && <button className="profile-button" type="button" onClick={startEditing}>Editar perfil</button>}
            />
            <form className="profile-form" onSubmit={saveProfile}>
              <div className="profile-fields">
                <label className="profile-field" htmlFor="profile-name">
                  <span>Nome completo</span>
                  <input id="profile-name" autoComplete="name" maxLength={100} value={editing ? draft.name : profile.name} readOnly={!editing} required onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
                </label>
                <label className="profile-field profile-field--locked" htmlFor="profile-email">
                  <span>Email <small>Não editável</small></span>
                  <input id="profile-email" type="email" value={profile.email} readOnly />
                </label>
                <label className="profile-field profile-field--locked" htmlFor="profile-birth-date">
                  <span>Data de nascimento <small>Não editável</small></span>
                  <input id="profile-birth-date" value={formatBirthDate(profile.birth_date)} readOnly />
                </label>
                <label className="profile-field" htmlFor="profile-gender">
                  <span>Género</span>
                  <select id="profile-gender" value={editing ? draft.gender : profile.gender} disabled={!editing} onChange={(event) => setDraft((current) => ({ ...current, gender: event.target.value }))}>
                    {genders.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                  </select>
                </label>
                <label className="profile-field" htmlFor="profile-schoolyear">
                  <span>Ano de escolaridade</span>
                  <select id="profile-schoolyear" value={editing ? draft.schoolyear : profile.schoolyear || ''} disabled={!editing} required onChange={(event) => setDraft((current) => ({ ...current, schoolyear: event.target.value }))}>
                    <option value="" disabled>Seleciona o ano</option>
                    {schoolYears.map((year) => <option value={year} key={year}>{year}</option>)}
                  </select>
                </label>
                <label className="profile-field" htmlFor="profile-language">
                  <span>Idioma da plataforma</span>
                  <select id="profile-language" value={editing ? draft.language_code : profile.language_code} disabled={!editing} onChange={(event) => setDraft((current) => ({ ...current, language_code: event.target.value }))}>
                    <option value="pt">Português</option>
                    <option value="en">English</option>
                  </select>
                </label>
              </div>
              {editing && <div className="profile-form__actions">
                <button className="button button--primary" type="submit" disabled={saving}>{saving ? 'A guardar…' : 'Guardar alterações'}</button>
                <button className="profile-button profile-button--quiet" type="button" onClick={cancelEditing} disabled={saving}>Cancelar</button>
              </div>}
            </form>
          </section>

          <section className="profile-panel profile-panel--badges" id="badges-certificados" aria-labelledby="profile-badges-title">
            <PanelHeading
              eyebrow="O teu percurso"
              title="Badges e certificados"
              id="profile-badges-title"
              action={<span className="profile-badge-count">{isDemo ? '2 de 3' : '0 de 3'}</span>}
            />
            {isDemo ? (
              <ul className="profile-badges">
                {demoBadges.map((badge) => (
                  <li key={badge.title}>
                    <span className="profile-badge-icon" aria-hidden="true">★</span>
                    <span><strong>{badge.title}</strong><small>{badge.area}</small></span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="profile-empty">Ainda não há conquistas disponíveis para mostrar.</p>
            )}
            <div className="profile-certificates">
              <h3>Certificados</h3>
              <p>{isDemo ? 'Certificado de conclusão do recurso' : 'Os certificados que desbloqueares vão aparecer aqui.'}</p>
              <button className="profile-button profile-button--quiet" type="button" disabled title="A consulta de certificados ainda não está disponível">Ver certificados</button>
            </div>
          </section>

          <section className="profile-panel profile-panel--privacy" id="privacidade" aria-labelledby="profile-privacy-title">
            <PanelHeading eyebrow="Os teus dados" title="Privacidade e conta" id="profile-privacy-title" />
            <div className="profile-privacy-grid">
              <article className="profile-privacy-card">
                <h3>Consentimento parental</h3>
                {isMinor ? (
                  <>
                    <p className="profile-privacy-status"><span aria-hidden="true">●</span> Autorização registada</p>
                    <p>{isDemo ? 'Sofia Sousa · 3 set. 2026' : 'A conta está ativa e o consentimento necessário está registado.'}</p>
                    <button className="profile-button profile-button--quiet" type="button" disabled title="A revogação ainda não está disponível nesta página">Revogar autorização</button>
                  </>
                ) : <p>Esta conta não precisa de consentimento parental.</p>}
              </article>
              <article className="profile-privacy-card">
                <h3>Os teus dados pessoais</h3>
                <p>Podes pedir uma cópia dos dados ou eliminar a conta e os dados associados.</p>
                <div className="profile-privacy-actions">
                  <button className="profile-button profile-button--quiet" type="button" disabled title="A exportação de dados pessoais ainda não está disponível">Pedir cópia</button>
                  <button className="profile-button profile-button--danger" type="button" disabled title="A eliminação de conta ainda não está disponível">Eliminar a minha conta</button>
                </div>
              </article>
            </div>
            <p className="profile-feature-note">As ações de revogação, exportação e eliminação ainda não estão ligadas a operações do servidor.</p>
          </section>
        </div>
      </div>
    </>
  );
}
