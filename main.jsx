import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [mode, setMode] = useState('login');
  const [tab, setTab] = useState('discover');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadMine();
    else { setProfile(null); setProfiles([]); }
  }, [session]);

  async function loadMine() {
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    setProfile(data);
    const { data: others, error } = await supabase.from('profiles').select('id, display_name, age, city, about, photo_url')
      .neq('id', session.user.id).order('created_at', { ascending: false }).limit(60);
    if (error) setNotice(error.message); else setProfiles(others || []);
  }
  async function auth(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    const f = new FormData(e.currentTarget);
    const email = f.get('email'), password = f.get('password');
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setNotice(result.error.message);
    else if (mode === 'signup') setNotice('Účet byl založen. Pokud je vyžadováno potvrzení e-mailu, otevři zprávu ve své schránce.');
  }
  async function saveProfile(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    const f = new FormData(e.currentTarget);
    const payload = { id: session.user.id, display_name: f.get('name'), age: Number(f.get('age')), city: f.get('city'), about: f.get('about'), photo_url: f.get('photo') || null };
    const { error } = await supabase.from('profiles').upsert(payload);
    setBusy(false); setNotice(error ? error.message : 'Profil byl uložen.'); if (!error) loadMine();
  }
  async function like(id) {
    const { error } = await supabase.from('likes').insert({ from_user: session.user.id, to_user: id });
    setNotice(error ? (error.code === '23505' ? 'Tento profil už máš označený jako sympatický.' : error.message) : 'Sympatie odeslána.');
  }
  async function report(id) {
    const reason = prompt('Proč chceš tento profil nahlásit?');
    if (!reason) return;
    const { error } = await supabase.from('reports').insert({ reporter_id: session.user.id, reported_user_id: id, reason });
    setNotice(error ? error.message : 'Děkujeme, oznámení bylo předáno ke kontrole.');
  }
  async function signout() { await supabase.auth.signOut(); }

  if (!supabase) return <div className="setup"><h1>❤️ Seznamka World</h1><h2>Nejdříve připoj databázi</h2><p>Vytvoř projekt Supabase, spusť soubor <code>supabase/schema.sql</code> v SQL Editoru a doplň hodnoty do souboru <code>.env</code> podle <code>.env.example</code>.</p><p>Podrobný postup je v souboru README.</p></div>;

  return <><header><a className="brand" href="#">❤️ Seznamka <b>World</b></a>{session && <nav><button onClick={()=>setTab('discover')}>Seznamování</button><button onClick={()=>setTab('profile')}>Můj profil</button><button onClick={()=>setTab('premium')}>Premium</button><button onClick={signout}>Odhlásit</button></nav>}</header>
  <main>
    <section className="intro"><small>SVĚT NOVÝCH SETKÁNÍ</small><h1>Možná právě tady potkáš svou lásku.</h1><p>Seznamka pro dospělé, kteří chtějí poznat nové lidi, přátele nebo partnera.</p></section>
    {notice && <div className="notice">{notice}</div>}
    {!session ? <section className="panel auth"><h2>{mode === 'login' ? 'Vítej zpět' : 'Vytvoř si účet'}</h2><form onSubmit={auth}><label>E-mail<input name="email" type="email" required autoComplete="email"/></label><label>Heslo<input name="password" type="password" required minLength="8" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/></label>{mode === 'signup' && <p className="muted">Registrací potvrzuješ, že je ti alespoň 18 let. Před spuštěním služby doplň právní dokumenty a ověření věku.</p>}<button className="primary" disabled={busy}>{busy ? 'Pracuji…' : mode === 'login' ? 'Přihlásit se' : 'Zaregistrovat se'}</button></form><button className="link" onClick={()=>setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Ještě nemám účet – registrace' : 'Už mám účet – přihlásit'}</button></section>
    : <>
      {tab === 'discover' && <><div className="row"><h2>Lidé, které můžeš poznat</h2><button className="secondary" onClick={loadMine}>Obnovit</button></div><div className="cards">{profiles.map(p=><article className="person" key={p.id}>{p.photo_url ? <img src={p.photo_url} alt="Profilová fotografie"/> : <div className="placeholder">❤️</div>}<div className="pad"><h3>{p.display_name || 'Nový člen'}{p.age ? `, ${p.age}` : ''}</h3><p className="muted">📍 {p.city || 'Místo neuvedeno'}</p><p>{p.about || 'Tento člen zatím nepřidal představení.'}</p><div className="actions"><button className="primary" onClick={()=>like(p.id)}>♡ Sympatie</button><button className="secondary" onClick={()=>report(p.id)}>Nahlásit</button></div></div></article>)}</div>{profiles.length===0 && <p className="panel">Zatím tu nejsou žádné profily. Vytvoř svůj profil a vrať se později.</p>}</>}
      {tab === 'profile' && <section className="panel"><h2>Můj profil</h2><form onSubmit={saveProfile} className="formgrid"><label>Jméno nebo přezdívka<input name="name" required maxLength="50" defaultValue={profile?.display_name || ''}/></label><label>Věk (18+)<input name="age" type="number" min="18" max="110" required defaultValue={profile?.age || ''}/></label><label>Město<input name="city" maxLength="80" defaultValue={profile?.city || ''}/></label><label>Adresa fotografie (URL)<input name="photo" type="url" defaultValue={profile?.photo_url || ''}/></label><label className="wide">Něco o sobě<textarea name="about" rows="4" maxLength="700" defaultValue={profile?.about || ''}/></label><button className="primary" disabled={busy}>Uložit profil</button></form><p className="muted">Fotografie přes URL je pro první technickou verzi. Bezpečné nahrávání fotek do úložiště doplníme před ostrým spuštěním.</p></section>}
      {tab === 'premium' && <section className="panel"><small className="eyebrow">SEZNAMKA WORLD PREMIUM</small><h2>Více možností pro seznamování</h2><ul><li>Pokročilé filtry vyhledávání</li><li>Zobrazení, komu se líbíš</li><li>Rozšířené možnosti profilu</li></ul><p className="muted">Placené členství je zatím pouze návrh. Platby se nesbírají. Před aktivací doplníme platební bránu, ceny, storna a správu předplatného.</p></section>}
    </>}
  </main><footer>Seznamka World · Pouze pro osoby 18+ · Respekt a bezpečí</footer></>;
}
createRoot(document.getElementById('root')).render(<App/>);
