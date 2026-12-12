import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin, Utensils, Users, Luggage, Plus, Search, Pencil,
  Trash2, ChevronLeft, ChevronRight, RefreshCw, Upload, X, ShieldCheck, Image as ImageIcon,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.jsx';

const FOOD_TYPES = ['Famous Food', 'Sweets', 'Handicrafts', 'Traditional Products', 'Clothing'];
const CATEGORIES = ['Adventure', 'Agro', 'Archaeological', 'Beach', 'Cultural', 'Dam', 'Forest', 'Heritage', 'Hill', 'Historical', 'Island', 'Lake', 'Museum', 'Nature', 'Park', 'Recreation', 'Religious', 'River', 'Village', 'Waterfall', 'Wildlife', 'Wildlife Park'];
const PAGE_SIZE = 12;
const inputClass = 'w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline focus:outline-2 focus:outline-[#006A4E]/30';
const primaryClass = 'px-4 py-2.5 bg-[#006A4E] text-white rounded-xl text-sm font-semibold hover:bg-[#00553E] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer';
const secondaryClass = 'px-3 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-semibold hover:border-[#006A4E] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1.5';

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.error || 'Request failed. Please try again.');
  return result;
}
const jsonRequest = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const adminURL = kind => '/api/admin/' + kind;

function Field({ label, children, wide = false }) {
  return <label className={wide ? 'sm:col-span-2 space-y-1' : 'space-y-1'}>
    <span className="block text-xs font-semibold text-slate-700">{label}</span>
    {children}
  </label>;
}

function ContentEditor({ kind, record, districts, onClose, onSaved }) {
  const isPlace = kind === 'destinations';
  const [form, setForm] = useState(() => ({
    name: '', nameBn: '', districtId: districts[0]?.id || 'dist-dhaka', description: '', imageUrl: '',
    ...(isPlace ? { category: 'Nature', descriptionBn: '', estimatedCostBdt: 3500, entryFeeBdt: 0,
      lat: '', lng: '', bestTime: '', openingHours: '', nearbyHotels: '', nearbyRestaurants: '',
      transportInfo: '', safetyNotes: '', isPopular: false, isHiddenGem: false, published: true }
      : { type: 'Famous Food', recognition: '' }),
    ...record,
  }));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const editorRef = useRef(null);
  useEffect(() => { editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, []);
  const set = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const field = (key, label, { wide = false, required = false, type = 'text', min, step, multiline = false } = {}) => (
    <Field label={label} wide={wide}>
      {multiline
        ? <textarea className={inputClass} rows={3} value={form[key] ?? ''} onChange={e => set(key, e.target.value)} required={required}/>
        : <input className={inputClass} type={type} value={form[key] ?? ''} onChange={e => set(key, e.target.value)} required={required} min={min} step={step}/>}
    </Field>
  );
  async function uploadPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPEG, PNG or WebP photo of at most 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const result = await api('/api/admin/images', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      set('imageUrl', result.imageUrl);
    } catch (err) { setError(err.message); }
    finally { setUploading(false); }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || uploading) return;
    setError('');
    setBusy(true);
    try {
      const payload = { ...form, name: form.name.trim(), nameBn: form.nameBn?.trim() || form.name.trim() };
      if (isPlace) {
        for (const key of ['estimatedCostBdt', 'entryFeeBdt']) payload[key] = Number(form[key]);
        for (const key of ['lat', 'lng']) {
          if (form[key] === '' || form[key] == null) delete payload[key];
          else payload[key] = Number(form[key]);
        }
        // The server supplies a correctly labelled district photo when a new place has no photo.
        if (!record && !payload.imageUrl) delete payload.imageUrl;
      }
      if (!isPlace) payload.recognition = payload.recognition || '';
      const result = await api(adminURL(kind) + (record ? '/' + encodeURIComponent(record.id) : ''), jsonRequest(record ? 'PATCH' : 'POST', payload));
      await onSaved(result, record ? 'Changes saved.' : 'New item added.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section ref={editorRef} className="scroll-mt-24 bg-white border border-[#006A4E]/30 rounded-2xl p-5 sm:p-6 shadow-sm">
    <div className="flex items-start justify-between gap-4 mb-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{record ? 'Edit' : 'Add'} {isPlace ? 'destination' : 'food / product'}</h2>
        <p className="text-xs text-slate-500 mt-1">Update the information shown to travellers.</p>
      </div>
      <button type="button" aria-label="Close editor" className={secondaryClass} onClick={onClose} disabled={busy || uploading}><X size={16}/></button>
    </div>
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('name', 'Name (English)', { required: true })}
        {field('nameBn', 'Name (Bangla)')}
        <Field label="District">
          <select className={inputClass} required value={form.districtId} onChange={e => set('districtId', e.target.value)}>
            {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field label={isPlace ? 'Category' : 'Type'}>
          <select className={inputClass} value={isPlace ? form.category : form.type} onChange={e => set(isPlace ? 'category' : 'type', e.target.value)}>
            {[...new Set(isPlace ? [...CATEGORIES, form.category] : FOOD_TYPES)].filter(Boolean).map(value => <option key={value}>{value}</option>)}
          </select>
        </Field>
        {field('description', 'Description', { wide: true, multiline: true })}
        {isPlace && field('descriptionBn', 'Description (Bangla)', { wide: true, multiline: true })}
        {!isPlace && field('recognition', 'Recognition / GI status', { wide: true })}
        {isPlace && <>
          {field('estimatedCostBdt', 'Estimated trip cost (৳)', { type: 'number', min: 0, step: 1, required: true })}
          {field('entryFeeBdt', 'Entry fee (৳)', { type: 'number', min: 0, step: 1, required: true })}
        </>}
      </div>
      <div className="rounded-xl border border-slate-200 p-4">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><ImageIcon size={16}/> Photo</h3>
        <div className="mt-3 flex flex-col sm:flex-row gap-4">
          <SafeImage src={form.imageUrl} alt={form.name || 'Photo preview'} className="w-full sm:w-40 h-28 rounded-lg object-cover shrink-0" compact/>
          <div className="flex-1 min-w-0 space-y-2">
            <Field label="Photo URL or project image path"><input className={inputClass} value={form.imageUrl || ''} placeholder="https://… or /public/images/…" onChange={e => set('imageUrl', e.target.value)}/></Field>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#006A4E] cursor-pointer">
              <Upload size={15}/> {uploading ? 'Uploading…' : 'Upload or replace a photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadPhoto} disabled={uploading || busy}/>
            </label>
            <p className="text-xs text-slate-500">JPEG, PNG or WebP, up to 5 MB. Use a photo you have permission to publish.</p>
          </div>
        </div>
      </div>
      {isPlace && <>
        <details className="rounded-xl border border-slate-200 p-4">
          <summary className="text-sm font-semibold text-slate-800 cursor-pointer">Location and travel information</summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            {field('lat', 'Latitude (optional)', { type: 'number', step: 'any' })}
            {field('lng', 'Longitude (optional)', { type: 'number', step: 'any' })}
            {field('bestTime', 'Best time to visit')}
            {field('openingHours', 'Opening hours')}
            {field('nearbyHotels', 'Nearby hotels')}
            {field('nearbyRestaurants', 'Nearby restaurants')}
            {field('transportInfo', 'Transport information', { wide: true })}
            {field('safetyNotes', 'Safety notes', { wide: true })}
          </div>
        </details>
        <div className="flex flex-wrap gap-4">
          {[['published', 'Published'], ['isPopular', 'Popular destination'], ['isHiddenGem', 'Hidden gem']].map(([key, label]) =>
            <label key={key} className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" className="accent-[#006A4E] size-4" checked={Boolean(form[key])} onChange={e => set(key, e.target.checked)}/>{label}
            </label>)}
        </div>
      </>}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className={primaryClass} type="submit" disabled={busy || uploading}>{busy ? 'Saving…' : record ? 'Save changes' : 'Add item'}</button>
        <button className={secondaryClass} type="button" disabled={busy || uploading} onClick={onClose}>Cancel</button>
      </div>
    </form>
  </section>;
}

export function AdminPage({ user, districts, onRefreshData }) {
  const [tab, setTab] = useState('destinations');
  const [data, setData] = useState({ overview: null, destinations: [], foods: [], users: [] });
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('all');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const load = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    setLoading(true);
    try {
      const [overview, destinations, foods, users] = await Promise.all(
        ['overview', 'destinations', 'foods', 'users'].map(key => api(adminURL(key)))
      );
      setData({ overview, destinations, foods, users });
    } catch (err) { setNotice({ error: true, text: err.message }); }
    finally { setLoading(false); }
  }, [user?.id, user?.role]);
  useEffect(() => { load(); }, [load]);
  function changeTab(next) {
    setTab(next); setQuery(''); setDistrict('all'); setType('all'); setStatus('all'); setPage(1); setEditor(null);
  }
  const isUsers = tab === 'users';
  const isPlace = tab === 'destinations';
  const categories = useMemo(() => isPlace ? [...new Set(data.destinations.map(row => row.category))].sort() : isUsers ? ['ADMIN', 'USER'] : FOOD_TYPES, [isPlace, isUsers, data.destinations]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data[tab].filter(row => {
      const matches = [row.name, row.nameBn, row.email, row.districtName, row.category, row.type].some(value => String(value || '').toLowerCase().includes(q));
      if (!matches) return false;
      if (isUsers) return (type === 'all' || row.role === type) && (status === 'all' || (status === 'active' ? !row.isSuspended : row.isSuspended));
      if (district !== 'all' && row.districtId !== district) return false;
      if (type !== 'all' && (isPlace ? row.category : row.type) !== type) return false;
      if (isPlace && status !== 'all') {
        if (status === 'published' && !row.published) return false;
        if (status === 'draft' && row.published) return false;
        if (status === 'popular' && !row.isPopular) return false;
        if (status === 'hidden' && !row.isHiddenGem) return false;
      }
      return true;
    });
  }, [data, tab, query, district, type, status, isUsers, isPlace]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shownPage = Math.min(page, pageCount);
  const visible = filtered.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE);
  async function saved(_result, message) {
    setEditor(null);
    await Promise.all([load(), onRefreshData()]);
    setNotice({ text: message });
  }
  async function mutate(url, options, message, refreshPublic = true) {
    if (busy) return;
    setBusy(true); setNotice(null);
    try {
      await api(url, options);
      await Promise.all([load(), ...(refreshPublic ? [onRefreshData()] : [])]);
      setNotice({ text: message });
    } catch (err) { setNotice({ error: true, text: err.message }); }
    finally { setBusy(false); }
  }
  function remove(row) {
    if (!window.confirm(`Delete "${row.name}"? This will remove the item from the catalogue.`)) return;
    mutate(adminURL(tab) + '/' + encodeURIComponent(row.id), { method: 'DELETE' }, 'Item deleted.');
  }
  function changeUser(row, fields, action) {
    if (!window.confirm(`${action} for ${row.name}? Their current login session will be ended.`)) return;
    mutate('/api/admin/users/' + encodeURIComponent(row.id), jsonRequest('PATCH', fields), 'User updated.', false);
  }

  if (!user || user.role !== 'ADMIN') return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><h1 className="text-2xl font-bold">Admin access required</h1><p className="text-slate-500 mt-2">Sign in with an administrator account.</p></div>;
  const overview = data.overview;
  const stats = [
    ['Districts', overview?.districts, MapPin, 'All 64 districts'],
    ['Destinations', overview?.destinations, MapPin, overview ? `${overview.publishedDestinations} published · ${overview.drafts} drafts` : ''],
    ['Foods & products', overview?.foods, Utensils, 'Across Bangladesh'],
    ['Registered users', overview?.users, Users, overview ? `${overview.activeUsers} active · ${overview.suspendedUsers} suspended` : ''],
    ['Saved trips', overview?.trips, Luggage, 'Total itineraries'],
  ];
  return <div className="page-shell py-8 pb-24 space-y-6">
    <header className="flex flex-wrap justify-between items-end gap-4">
      <div>
        <div className="flex items-center gap-2 text-[#006A4E] text-xs font-semibold"><ShieldCheck size={17}/> Admin workspace</div>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Manage BanglaVoyage content and traveller accounts.</p>
      </div>
      <button className={secondaryClass} onClick={load} disabled={loading || busy}><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/> Refresh</button>
    </header>
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {stats.map(([label, count, Icon, note]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex justify-between items-center gap-2"><span className="text-xs font-semibold text-slate-500">{label}</span><span className="bg-emerald-50 text-[#006A4E] rounded-lg p-2"><Icon size={17}/></span></div>
        <div className="text-3xl font-extrabold text-slate-900 mt-2">{count ?? '—'}</div>
        <p className="text-xs text-slate-500 mt-1">{note || 'Loading'}</p>
      </div>)}
    </div>
    {notice && <div role={notice.error ? 'alert' : 'status'} className={`flex items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm ${notice.error ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-[#006A4E]'}`}>
      {notice.text}<button aria-label="Dismiss notice" onClick={() => setNotice(null)}><X size={16}/></button>
    </div>}
    <div className="flex flex-wrap gap-2 items-center justify-between">
      <nav aria-label="Admin sections" className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {[['destinations', 'Destinations', MapPin], ['foods', 'Foods & products', Utensils], ['users', 'Users', Users]].map(([id, label, Icon]) =>
          <button key={id} type="button" onClick={() => changeTab(id)} aria-pressed={tab === id} className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${tab === id ? 'bg-white shadow-sm text-[#006A4E]' : 'text-slate-600'}`}><Icon size={16}/>{label}</button>)}
      </nav>
      {!isUsers && <button className={primaryClass} onClick={() => setEditor({ kind: tab, record: null })} disabled={busy || loading}><Plus size={16}/> Add {isPlace ? 'destination' : 'food / product'}</button>}
    </div>
    {editor && <ContentEditor key={editor.kind + (editor.record?.id || '-new')} kind={editor.kind} record={editor.record} districts={districts} onClose={() => setEditor(null)} onSaved={saved}/>}
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{isUsers ? 'User accounts' : isPlace ? 'Destination catalogue' : 'Food & product catalogue'}</h2>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-44 flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search catalogue" className={inputClass + ' pl-10'} placeholder={isUsers ? 'Search name or email' : 'Search name, district or category'} value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></div>
          {!isUsers && <select aria-label="Filter district" className={inputClass + ' sm:w-40'} value={district} onChange={e => { setDistrict(e.target.value); setPage(1); }}><option value="all">All districts</option>{districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
          <select aria-label={isUsers ? 'Filter role' : 'Filter category'} className={inputClass + ' sm:w-44'} value={type} onChange={e => { setType(e.target.value); setPage(1); }}><option value="all">{isUsers ? 'All roles' : 'All categories'}</option>{categories.map(c => <option key={c}>{c}</option>)}</select>
          {(isPlace || isUsers) && <select aria-label="Filter status" className={inputClass + ' sm:w-36'} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="all">All statuses</option>{(isUsers ? [['active','Active'],['suspended','Suspended']] : [['published','Published'],['draft','Draft'],['popular','Popular'],['hidden','Hidden gem']]).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select>}
        </div>
        <p className="text-xs text-slate-500">{filtered.length} of {data[tab].length} records</p>
      </div>
      {loading ? <div className="p-12 text-center text-slate-500 text-sm">Loading records…</div> : visible.length === 0 ? <div className="p-12 text-center text-slate-500 text-sm">No matching records.</div> :
        <div className="divide-y divide-slate-100">
          {visible.map(row => <article key={row.id} className="p-4 sm:px-5 flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {isUsers ? <div className="rounded-full bg-emerald-50 text-[#006A4E] size-12 flex items-center justify-center font-bold shrink-0">{row.name?.slice(0, 1).toUpperCase()}</div> :
                <SafeImage src={row.imageUrl} alt={row.name} className="w-16 h-14 object-cover rounded-lg shrink-0" compact/>}
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 break-words">{row.name}</h3>
                <p className="text-xs text-slate-500 break-words">{isUsers ? row.email : `${row.districtName} · ${isPlace ? row.category : row.type}`}</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {isUsers ? <>
                    <span className="rounded-md bg-slate-100 text-slate-700 px-2 py-0.5 text-[11px] font-semibold">{row.role}{row.id === user.id ? ' · You' : ''}</span>
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${row.isSuspended ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-[#006A4E]'}`}>{row.isSuspended ? 'Suspended' : 'Active'}</span>
                    <span className="text-[11px] text-slate-500">{row.tripCount} trips · {row.visitedCount} districts</span>
                  </> : isPlace ? <>
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${row.published ? 'bg-emerald-50 text-[#006A4E]' : 'bg-amber-50 text-amber-700'}`}>{row.published ? 'Published' : 'Draft'}</span>
                    {row.isPopular && <span className="text-[11px] bg-violet-50 text-violet-700 px-2 py-0.5 rounded-md">Popular</span>}
                    {row.isHiddenGem && <span className="text-[11px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md">Hidden gem</span>}
                  </> : row.recognition && <span className="text-[11px] text-[#006A4E]">{row.recognition}</span>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              {isUsers ? <>
                <button className={secondaryClass} disabled={busy || row.id === user.id} onClick={() => changeUser(row, { role: row.role === 'ADMIN' ? 'USER' : 'ADMIN' }, row.role === 'ADMIN' ? 'Remove admin privileges' : 'Grant admin privileges')}>{row.role === 'ADMIN' ? 'Make user' : 'Make admin'}</button>
                <button className={secondaryClass + (row.isSuspended ? '' : ' text-red-700')} disabled={busy || row.id === user.id} onClick={() => changeUser(row, { isSuspended: !row.isSuspended }, row.isSuspended ? 'Reactivate account' : 'Suspend account')}>{row.isSuspended ? 'Reactivate' : 'Suspend'}</button>
              </> : <>
                <button className={secondaryClass} disabled={busy} onClick={() => setEditor({ kind: tab, record: row })}><Pencil size={15}/> Edit</button>
                {isPlace && <button className={secondaryClass} disabled={busy} onClick={() => mutate(adminURL(tab) + '/' + encodeURIComponent(row.id), jsonRequest('PATCH', { published: !row.published }), row.published ? 'Destination moved to drafts.' : 'Destination published.')}>{row.published ? 'Unpublish' : 'Publish'}</button>}
                <button className={secondaryClass + ' text-red-700 hover:border-red-400'} disabled={busy} onClick={() => remove(row)} aria-label={`Delete ${row.name}`}><Trash2 size={15}/> Delete</button>
              </>}
            </div>
          </article>)}
        </div>}
      <div className="border-t border-slate-200 p-4 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Page {shownPage} of {pageCount}</p>
        <div className="flex gap-2"><button className={secondaryClass} disabled={shownPage <= 1 || loading} onClick={() => setPage(shownPage - 1)}><ChevronLeft size={16}/> Previous</button><button className={secondaryClass} disabled={shownPage >= pageCount || loading} onClick={() => setPage(shownPage + 1)}>Next <ChevronRight size={16}/></button></div>
      </div>
    </section>
  </div>;
}
