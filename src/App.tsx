import { useEffect, useMemo, useState } from "react";
import { Search, Gamepad2, Star, Settings, LogIn, Plus, X, ExternalLink, Play, Monitor, LogOut } from "lucide-react";

type Game = {
  id: string; title: string; platform: string; category: string; description: string;
  cover_url: string; game_url: string; featured: number; adblock_enabled: number;
};
const platforms = ["Todos", "PlayStation", "PS2", "PS3", "PS4", "PS5", "PSP", "PS Vita", "Xbox", "Xbox 360", "Xbox One", "Xbox Series X|S", "Nintendo", "NES", "Super Nintendo", "Nintendo 64", "GameCube", "Wii", "Wii U", "Switch", "Game Boy", "Game Boy Advance", "Nintendo DS", "Nintendo 3DS", "Mega Drive", "Master System", "Saturn", "Dreamcast", "Sega CD", "Atari", "Arcade", "PC", "Web", "Android", "iOS"];
const API = import.meta.env.VITE_API_URL || "https://keu-games.cybertech-triunfo.workers.dev";

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("Todos");
  const [selected, setSelected] = useState<Game | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [form, setForm] = useState({ title:"", platform:"PlayStation", category:"Geral", description:"", cover_url:"", game_url:"", featured:false, adblock_enabled:false });
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function loadGames() {
    try {
      const response = await fetch(`${API}/api/games`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.games) && data.games.length > 0) {
          setGames(data.games);
          return;
        }
      }
    } catch { /* Usa o catálogo público enquanto a API não estiver disponível. */ }
    try {
      const catalogResponse = await fetch("/catalog/keugames-seed.json");
      if (!catalogResponse.ok) throw new Error("Catálogo inicial indisponível.");
      const catalog = await catalogResponse.json() as { games: Omit<Game, "id" | "featured">[] };
      setGames((catalog.games || []).map((game, index) => ({
        ...game, id: `seed-${index + 1}`, featured: index === 0 ? 1 : 0
      })));
    } catch { setGames([]); }
  }
  useEffect(() => { loadGames(); }, []);

  const visibleGames = useMemo(() => games.filter(g => {
    const matchesPlatform = platform === "Todos" || g.platform === platform;
    const matchesSearch = (g.title + " " + g.description + " " + g.category).toLowerCase().includes(search.toLowerCase());
    const matchesFavorite = !showFavorites || favorites.includes(g.id);
    return matchesPlatform && matchesSearch && matchesFavorite;
  }), [games, platform, search, showFavorites, favorites]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoginError("");
    try {
      const res = await fetch(`${API}/api/login`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({password}) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível entrar.");
      setToken(data.token); setPassword("");
    } catch (err) { setLoginError(err instanceof Error ? err.message : "Falha no login."); }
  }
  async function importCatalog() {
    if (!confirm("Importar os jogos iniciais do Ported2Browser e PlayTab? Jogos já cadastrados serão ignorados.")) return;
    setImporting(true);
    try {
      const catalogResponse = await fetch("/catalog/keugames-seed.json");
      if (!catalogResponse.ok) throw new Error("Não foi possível carregar o catálogo inicial.");
      const catalog = await catalogResponse.json() as { games: Omit<Game, "id" | "featured">[] };
      const response = await fetch(`${API}/api/admin/games/bulk`, { method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify({games:catalog.games}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Falha ao importar.");
      await loadGames();
      alert(`Importação concluída: ${result.inserted} adicionados; ${result.skipped} já existiam.`);
    } catch (err) { alert(err instanceof Error ? err.message : "Falha ao importar catálogo."); }
    finally { setImporting(false); }
  }

  async function saveGame(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      const res = await fetch(`${API}/api/admin/games${editingId ? "/" + editingId : ""}`, { method:editingId ? "PUT" : "POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar.");
      setForm({title:"",platform:"PlayStation",category:"Geral",description:"",cover_url:"",game_url:"",featured:false,adblock_enabled:false});
      setEditingId(null);
      await loadGames();
    } catch (err) { alert(err instanceof Error ? err.message : "Erro ao salvar jogo."); }
    finally { setSaving(false); }
  }

  function editGame(game: Game) {
    setEditingId(game.id);
    setForm({title:game.title,platform:game.platform,category:game.category || "Geral",description:game.description || "",cover_url:game.cover_url || "",game_url:game.game_url,featured:Boolean(game.featured),adblock_enabled:Boolean(game.adblock_enabled)});
  }
  async function deleteGame(id: string) {
    if (!confirm("Excluir este jogo da biblioteca?")) return;
    const res = await fetch(`${API}/api/admin/games/${id}`, {method:"DELETE",headers:{Authorization:`Bearer ${token}`}});
    if (!res.ok) { alert("Não foi possível excluir o jogo."); return; }
    if (editingId === id) { setEditingId(null); setForm({title:"",platform:"PlayStation",category:"Geral",description:"",cover_url:"",game_url:"",featured:false,adblock_enabled:false}); }
    await loadGames();
  }

  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Gamepad2 size={25}/></span><span>KEU<span className="brand-accent">GAMES</span><small>SEU UNIVERSO DE JOGOS</small></span></a>
      <nav><button className={!showFavorites ? "nav-active" : ""} onClick={()=>setShowFavorites(false)}>Biblioteca</button><button className={showFavorites ? "nav-active" : ""} onClick={()=>setShowFavorites(true)}><Star size={15}/> Favoritos</button></nav>
      <button className="admin-button" onClick={()=>setAdminOpen(true)}><Settings size={16}/> Administrador</button>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span/> CENTRAL DE JOGOS</div><h1>Seu próximo jogo<br/><em>começa aqui.</em></h1><p>Uma biblioteca para explorar clássicos e descobrir novas aventuras.</p>
          <div className="hero-stats"><div><strong>{games.length.toString().padStart(2,"0")}</strong><span>JOGOS</span></div><i/><div><strong>{platforms.length-1}</strong><span>PLATAFORMAS</span></div><i/><div><strong>∞</strong><span>DIVERSÃO</span></div></div>
        </div>
        <div className="hero-art"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="console"><Gamepad2 size={100} strokeWidth={1.1}/><span>PRESS START</span></div><div className="float-chip chip-a">RETRO</div><div className="float-chip chip-b">PLAY</div></div>
      </section>
      <section className="library">
        <div className="section-heading"><div><div className="eyebrow">EXPLORE A COLEÇÃO</div><h2>{showFavorites ? "Seus favoritos" : "Biblioteca de jogos"}</h2></div><span className="result-count">{visibleGames.length} {visibleGames.length === 1 ? "JOGO" : "JOGOS"}</span></div>
        <div className="toolbar"><div className="search-box"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nome ou descrição..."/>{search && <button onClick={()=>setSearch("")}><X size={16}/></button>}</div><div className="platform-select"><Monitor size={16}/><select value={platform} onChange={e=>setPlatform(e.target.value)}>{platforms.map(p=><option key={p}>{p}</option>)}</select></div></div>
        {visibleGames.length ? <div className="game-grid">{visibleGames.map(game=><article className="game-card" key={game.id}>
          <button className="cover-button" onClick={()=>setSelected(game)}><div className="cover">{game.cover_url ? <img src={game.cover_url} alt={game.title} loading="lazy"/> : <div className="cover-placeholder"><Gamepad2 size={44}/><span>KEU GAMES</span></div>}<span className="platform-tag">{game.platform}</span>{game.featured ? <span className="featured-tag"><Star size={12} fill="currentColor"/> DESTAQUE</span> : null}<span className="cover-play"><Play size={20} fill="currentColor"/></span></div></button>
          <div className="game-info"><div><h3>{game.title}</h3><p>{game.category || "Geral"}</p></div><button className={favorites.includes(game.id) ? "favorite active" : "favorite"} aria-label="Favoritar" onClick={()=>setFavorites(old=>old.includes(game.id)?old.filter(x=>x!==game.id):[...old,game.id])}><Star size={18} fill={favorites.includes(game.id) ? "currentColor" : "none"}/></button></div>
        </article>)}</div> : <div className="empty-state"><Gamepad2 size={42}/><h3>{games.length ? "Nenhum jogo encontrado" : "Sua biblioteca está pronta para começar"}</h3><p>{games.length ? "Tente outro nome ou plataforma." : "Os jogos adicionados pelo administrador aparecerão aqui."}</p></div>}
      </section>
    </main>
    <footer><span>KEU<span className="brand-accent">GAMES</span></span><span>Uma biblioteca feita para quem ama jogar.</span><span>© 2026 Keu-Games</span></footer>

    {selected && <div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="detail-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}><X/></button>{selected.cover_url && <img className="detail-cover" src={selected.cover_url} alt=""/>}<div className="detail-content"><span className="eyebrow">{selected.platform} · {selected.category}</span><h2>{selected.title}</h2><p>{selected.description || "Prepare-se para jogar."}</p><a className="primary-button" href={selected.game_url} target="_blank" rel="noreferrer"><Play size={17} fill="currentColor"/> Abrir jogo <ExternalLink size={15}/></a><small>O jogo será aberto no site de origem. Alguns sites não permitem reprodução incorporada.</small>{selected.adblock_enabled ? <small className="adblock-note">Proteção contra anúncios solicitada para este jogo. O bloqueio efetivo depende de uma extensão compatível instalada no navegador.</small> : null}<small className="adblock-note">Quer filtrar anúncios também dentro do site do jogo? Instale o KeuGames AdBlock no navegador. <a href="https://github.com/cybertechtriunfo-coder/Keu-Games/tree/feature/keugames-adblock-ghostery-20261224/adblock-extension" target="_blank" rel="noreferrer">Ver extensão e instruções</a>. A eficácia depende do navegador e do jogo.</small></div></div></div>}

    {adminOpen && <div className="modal-backdrop" onClick={()=>setAdminOpen(false)}><div className="admin-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAdminOpen(false)}><X/></button><div className="eyebrow">ÁREA RESTRITA</div><h2>Painel do administrador</h2>{!token ? <form onSubmit={login} className="admin-form"><label>Senha de administrador<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{loginError && <p className="form-error">{loginError}</p>}<button className="primary-button"><LogIn size={17}/> Entrar</button></form> : <><div className="admin-top"><p>Gerencie os jogos da biblioteca.</p><button className="text-button" onClick={()=>setToken("")}><LogOut size={15}/> Sair</button></div><button type="button" className="primary-button" onClick={importCatalog} disabled={importing}><Plus size={17}/> {importing ? "Importando catálogo..." : "Importar jogos do Ported2Browser e PlayTab"}</button><form onSubmit={saveGame} className="admin-form"><label>Nome do jogo<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></label><div className="form-row"><label>Plataforma<select value={form.platform} onChange={e=>setForm({...form,platform:e.target.value})}>{platforms.filter(p=>p!=="Todos").map(p=><option key={p}>{p}</option>)}</select></label><label>Categoria<input value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></label></div><label>Link da capa (URL)<input type="url" value={form.cover_url} onChange={e=>setForm({...form,cover_url:e.target.value})} placeholder="https://..."/></label><label>Link do jogo<input type="url" value={form.game_url} onChange={e=>setForm({...form,game_url:e.target.value})} placeholder="https://..." required/></label><label>Descrição<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="check-label"><input type="checkbox" checked={form.featured} onChange={e=>setForm({...form,featured:e.target.checked})}/> Marcar como destaque</label><label className="check-label"><input type="checkbox" checked={form.adblock_enabled} onChange={e=>setForm({...form,adblock_enabled:e.target.checked})}/> Ativar bloqueio de anúncios para este jogo</label><small className="adblock-note">Esta opção salva a preferência no cadastro. Para bloquear anúncios de verdade, o visitante ainda precisa usar um navegador com a extensão KeuGames AdBlock instalada.</small><button className="primary-button" disabled={saving}><Plus size={17}/> {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Adicionar jogo"}</button>{editingId && <button type="button" className="text-button" onClick={()=>{setEditingId(null);setForm({title:"",platform:"PlayStation",category:"Geral",description:"",cover_url:"",game_url:"",featured:false,adblock_enabled:false});}}>Cancelar edição</button>}</form><div className="admin-games"><h3>Jogos cadastrados ({games.length})</h3>{games.map(game=><div className="admin-game-row" key={game.id}><span>{game.title}<small>{game.platform}</small></span><button type="button" className="text-button" onClick={()=>editGame(game)}>Editar</button><button type="button" className="danger-button" onClick={()=>deleteGame(game.id)}>Excluir</button></div>)}</div></>}</div></div>}
  </div>;
}