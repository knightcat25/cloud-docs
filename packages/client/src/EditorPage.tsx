import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import { Highlight } from '@tiptap/extension-highlight';
import { api } from './api';
import ShareModal from './ShareModal';
import {
  ArrowLeft, Bold, Heading1, Heading2, Heading3, List, ListOrdered,
  Save, Share2, Trash2, Clock, Eye, Users, ChevronDown, ChevronUp,
  Search, X, Lock, Unlock, Tag, ChevronLeft, ChevronRight
} from 'lucide-react';
const FONT_SIZES = ['12px','14px','16px','18px','20px','24px','28px'];

export default function EditorPage({ user }: { user: any }) {
  const { id } = useParams<{ id: string }>();
  const docId = Number(id);
  const navigate = useNavigate();
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [fontSize, setFontSize] = useState('16px');
  const [showFontSize, setShowFontSize] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [showFind, setShowFind] = useState(false);
  const [findTerm, setFindTerm] = useState('');
  const [findTotal, setFindTotal] = useState(0);
  const [findIdx, setFindIdx] = useState(0);
  const [tags, setTags] = useState('');
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [encPassword, setEncPassword] = useState('');
  const saveTimer = useRef<any>(null);
  const lastSaved = useRef('');
  const matchesRef = useRef<any[]>([]);
  const findIdxRef = useRef(0);
  const isOwner = doc?.ownerId === user.id;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1,2,3] }, bulletList: { keepMarks: true }, orderedList: { keepMarks: true } }),
      Highlight,
      Placeholder.configure({ placeholder: '开始写作...' }),
      CharacterCount.configure({}),
    ],
    onUpdate: ({ editor: ed }) => {
      setWordCount(ed.storage.characterCount.characters());
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => autoSave(ed), 1500);
    },
    editorProps: { attributes: { class: 'tiptap prose prose-sm max-w-none focus:outline-none min-h-[60vh]', style: 'font-size:'+fontSize } },
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await api.docs.get(docId);
        setDoc(res.doc);
        setIsEncrypted(!!res.doc.isEncrypted);
        setTags(res.doc.tags || '');
        if (res.doc.isEncrypted) {
          const pw = prompt('此文档已加密，请输入密码：');
          if (!pw) { setError('需要密码'); setLoading(false); return; }
          try {
            const dec = await decryptContent(res.doc.encryptedContent||res.doc.content, pw);
            if (editor) { editor.commands.setContent(JSON.parse(dec)); lastSaved.current = dec; }
            setEncPassword(pw);
          } catch { setError('密码错误'); setLoading(false); return; }
        } else if (res.doc.content && editor) {
          try { editor.commands.setContent(JSON.parse(res.doc.content)); lastSaved.current = res.doc.content; } catch {}
        }
        // Restore reading position after content loads
        const key = 'doc-pos-'+docId;
        const saved = localStorage.getItem(key);
        if (saved) { let t=0; const iv=setInterval(()=>{window.scrollTo(0,parseInt(saved,10));if(++t>5)clearInterval(iv);},200); }
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [docId]);

  useEffect(() => {
    if (editor && doc && !editor.isDestroyed && !doc.isEncrypted && doc.content) {
      try { const p = JSON.parse(doc.content); if (p) { editor.commands.setContent(p); lastSaved.current = doc.content; setTimeout(() => setWordCount(editor.storage.characterCount.characters()), 100); } } catch {}
    }
  }, [editor, doc]);

  // Scroll position
  useEffect(() => {
    const key = 'doc-pos-'+docId;
    const saved = localStorage.getItem(key);
    if (saved) setTimeout(() => window.scrollTo(0, parseInt(saved,10)), 350);
    const onScroll = () => { if (window.scrollY > 50) localStorage.setItem(key, String(window.scrollY)); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { onScroll(); window.removeEventListener('scroll', onScroll); };
  }, [docId]);

  const autoSave = useCallback(async (ed?: any) => {
    const e = ed || editor;
    if (!e || !docId || !isOwner) return;
    let content = JSON.stringify(e.getJSON());
    if (isEncrypted && encPassword) content = await encryptContent(content, encPassword);
    if (content === lastSaved.current) return;
    setSaving(true);
    try {
      await api.docs.update(docId, { content, title: doc?.title, tags, isEncrypted: isEncrypted?1:0 });
      lastSaved.current = content; setSavedAt(Date.now());
    } catch {} finally { setSaving(false); }
  }, [editor, docId, doc, tags, isEncrypted, encPassword, isOwner]);

  async function saveTitle() {
    if (!doc || !isOwner) return;
    try { await api.docs.update(docId, { title: doc.title, tags, isEncrypted: isEncrypted?1:0 }); setSavedAt(Date.now()); } catch (e: any) { setError(e.message); }
  }
  function setHeading(level: 1|2|3) { editor?.chain().focus().toggleHeading({ level }).run(); }
  async function deleteDoc() {
    if (!confirm('确定删除？')) return;
    try { await api.docs.delete(docId); navigate('/'); } catch (e: any) { setError(e.message); }
  }
  function applyFontSize(size: string) { setFontSize(size); setShowFontSize(false); if (editor) editor.view.dom.style.fontSize = size; }

  // Find / highlight
  const clearHighlights = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().unsetMark('highlight').run();
    setFindTotal(0); setFindIdx(0);
  }, [editor]);

  const doFind = useCallback(() => {
    if (!editor || !findTerm) { clearHighlights(); return; }
    editor.chain().focus().unsetMark('highlight').run();
    const content = editor.state.doc.textContent;
    const term = findTerm.toLowerCase();
    const matches: { from: number; to: number }[] = [];
    let pos = 0;
    while ((pos = content.toLowerCase().indexOf(term, pos)) !== -1) {
      matches.push({ from: pos + 1, to: pos + term.length + 1 });
      pos += term.length;
    }
    if (matches.length === 0) { setFindTotal(0); setFindIdx(0); return; }
    matchesRef.current = matches;
    setFindTotal(matches.length); setFindIdx(1); findIdxRef.current = 1;
    const m = matches[0];
    editor.chain().setTextSelection({ from: m.from, to: m.to }).toggleMark('highlight').scrollIntoView().run();
  }, [editor, findTerm, clearHighlights]);

  function navigateFind(dir: 1|-1) {
    if (!editor || matchesRef.current.length === 0) return;
    let next = findIdxRef.current + dir;
    if (next < 1) next = matchesRef.current.length;
    if (next > matchesRef.current.length) next = 1;
    findIdxRef.current = next; setFindIdx(next);
    const m = matchesRef.current[next - 1];
    editor.chain().focus().unsetMark('highlight').run();
    editor.chain().setTextSelection({ from: m.from, to: m.to }).toggleMark('highlight').scrollIntoView().run();
  }

  useEffect(() => {
    function hk(e: KeyboardEvent) {
      if ((e.ctrlKey||e.metaKey) && e.key === 'f') { e.preventDefault(); setShowFind(true); }
      if ((e.ctrlKey||e.metaKey) && e.key === 's') { e.preventDefault(); autoSave(); }
    }
    window.addEventListener('keydown', hk);
    return () => window.removeEventListener('keydown', hk);
  }, [autoSave]);

  async function toggleEncryption() {
    if (!editor) return;
    if (isEncrypted) {
      if (!confirm('取消加密？')) return;
      setIsEncrypted(false); setEncPassword('');
    } else {
      const pw = prompt('设置加密密码（请牢记，无法找回）：');
      if (!pw || pw.length < 3) return;
      setIsEncrypted(true); setEncPassword(pw);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      autoSave(editor);
    }
  }

  async function encryptContent(c: string, p: string): Promise<string> {
    const e = new TextEncoder();
    const km = await crypto.subtle.importKey('raw', e.encode(p), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name:'PBKDF2', salt: e.encode('cd-s'), iterations: 100000, hash:'SHA-256' }, km, { name:'AES-GCM', length:256 }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, k, e.encode(c));
    const r = new Uint8Array(iv.length + enc.byteLength);
    r.set(iv); r.set(new Uint8Array(enc), iv.length);
    return btoa(String.fromCharCode(...r));
  }

  async function decryptContent(eb: string, p: string): Promise<string> {
    if (!eb) return '';
    const e = new TextEncoder();
    const km = await crypto.subtle.importKey('raw', e.encode(p), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name:'PBKDF2', salt: e.encode('cd-s'), iterations: 100000, hash:'SHA-256' }, km, { name:'AES-GCM', length:256 }, false, ['decrypt']);
    const d = Uint8Array.from(atob(eb), c => c.charCodeAt(0));
    const dec = await crypto.subtle.decrypt({ name:'AES-GCM', iv: d.slice(0,12) }, k, d.slice(12));
    return new TextDecoder().decode(dec);
  }

  if (loading) return <div className="flex items-center justify-center h-screen text-gray-400 text-sm">加载中...</div>;
  if (error) return (<div className="flex flex-col items-center justify-center h-screen gap-4"><p className="text-red-500 text-sm">{error}</p><button onClick={()=>navigate('/')} className="px-4 py-2 bg-gray-100 rounded-xl text-sm">返回首页</button></div>);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-3 h-12 flex items-center gap-1 overflow-x-auto">
          <button onClick={()=>navigate('/')} className="p-2 rounded-lg hover:bg-gray-100 flex-shrink-0"><ArrowLeft size={18} className="text-gray-500"/></button>
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <button onClick={()=>editor?.chain().focus().toggleBold().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('bold')?'bg-blue-50 text-blue-600':'text-gray-500')}><Bold size={16}/></button>
          {([1,2,3] as const).map(l=>{const I=l===1?Heading1:l===2?Heading2:Heading3;return <button key={l} onClick={()=>setHeading(l)} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('heading',{level:l})?'bg-blue-50 text-blue-600':'text-gray-500')}><I size={16}/></button>;})}
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <button onClick={()=>editor?.chain().focus().toggleBulletList().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('bulletList')?'bg-blue-50 text-blue-600':'text-gray-500')}><List size={16}/></button>
          <button onClick={()=>editor?.chain().focus().toggleOrderedList().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('orderedList')?'bg-blue-50 text-blue-600':'text-gray-500')}><ListOrdered size={16}/></button>
          <button onClick={()=>editor?.chain().focus().toggleMark('highlight').run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('highlight')?'bg-yellow-100 text-yellow-600':'text-gray-500')} title="高亮"><span className="text-sm font-bold">H</span></button>
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <div className="relative flex-shrink-0">
            <button onClick={()=>setShowFontSize(!showFontSize)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-xs font-medium text-gray-600"><span>Aa</span>{showFontSize?<ChevronUp size={12}/>:<ChevronDown size={12}/>}</button>
            {showFontSize&&<div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg p-1.5 z-50 flex flex-col gap-0.5 min-w-[90px]">{FONT_SIZES.map(s=><button key={s} onClick={()=>applyFontSize(s)} className={'px-3 py-1.5 rounded-lg text-left text-sm hover:bg-gray-100 '+(fontSize===s?'bg-blue-50 text-blue-600 font-medium':'text-gray-600')}>{s}</button>)}</div>}
          </div>
          {isOwner && <button onClick={()=>setShowFind(!showFind)} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(showFind?'bg-blue-50 text-blue-600':'text-gray-500')}><Search size={16}/></button>}
          {isOwner && <button onClick={toggleEncryption} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(isEncrypted?'text-green-500':'text-gray-400')} title={isEncrypted?'已加密':'加密文档'}>{isEncrypted?<Lock size={16}/>:<Unlock size={16}/>}</button>}
          <div className="flex-1"/>
          <span className="text-xs text-gray-400 flex-shrink-0 mr-1">{wordCount} 字</span>
          <span className="text-xs flex-shrink-0 mr-1">{saving?<span className="text-orange-400">保存中...</span>:savedAt?<span className="text-green-500 flex items-center gap-0.5"><Save size={10}/> 已保存</span>:null}</span>
          {isOwner&&<><button onClick={()=>setShowShare(true)} className="p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 text-gray-500"><Share2 size={16}/></button><button onClick={deleteDoc} className="p-2 rounded-lg hover:bg-red-50 flex-shrink-0 text-gray-400 hover:text-red-500"><Trash2 size={16}/></button></>}
        </div>
        {showFind&&<div className="max-w-3xl mx-auto px-3 py-2 border-t border-gray-100 flex items-center gap-2 bg-gray-50">
          <input type="text" placeholder="查找..." value={findTerm} onChange={e=>{setFindTerm(e.target.value);doFind();}} onKeyDown={e=>{if(e.key==='Enter')doFind();if(e.key==='Escape'){setShowFind(false);clearHighlights();}}} autoFocus className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"/>
          <span className="text-xs text-gray-400 flex-shrink-0">{findTotal>0?findIdx+'/'+findTotal:'无结果'}</span>
          <button onClick={()=>navigateFind(-1)} className="p-1 rounded hover:bg-gray-200"><ChevronLeft size={16}/></button>
          <button onClick={()=>navigateFind(1)} className="p-1 rounded hover:bg-gray-200"><ChevronRight size={16}/></button>
          <button onClick={()=>{setShowFind(false);clearHighlights();}} className="p-1 rounded hover:bg-gray-200"><X size={16}/></button>
        </div>}
      </header>
      <div className="bg-white border-b border-gray-50">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <input type="text" value={doc?.title||''} onChange={e=>setDoc({...doc,title:e.target.value})} onBlur={saveTitle} placeholder="无标题文档" disabled={!isOwner} className="w-full text-xl font-bold text-gray-800 outline-none bg-transparent placeholder-gray-300"/>
          {isOwner&&<div className="flex items-center gap-2 mt-2"><Tag size={14} className="text-gray-400"/><input type="text" placeholder="标签，逗号分隔" value={tags} onChange={e=>setTags(e.target.value)} onBlur={saveTitle} className="flex-1 text-xs text-gray-500 outline-none bg-transparent"/></div>}
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-400"><span className="flex items-center gap-1"><Clock size={11}/> {doc?.updatedAt?timeAgo(doc.updatedAt):''}</span>{doc?.visibility==='shared'&&<span className="flex items-center gap-1 text-green-500"><Users size={11}/> 已共享</span>}{isEncrypted&&<span className="flex items-center gap-1 text-green-500"><Lock size={11}/> 已加密</span>}{!isOwner&&<span className="text-orange-500">只读（来自 {doc?.ownerName}）</span>}</div>
        </div>
      </div>
      <div className="flex-1 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-6">{isOwner?<EditorContent editor={editor}/>:<div className="tiptap prose prose-sm max-w-none min-h-[60vh]" style={{fontSize}} dangerouslySetInnerHTML={{__html:render(doc?.content)}}/>}</div>
      </div>
      {showShare&&<ShareModal docId={docId} user={user} onClose={()=>setShowShare(false)}/>}
    </div>
  );
}

function timeAgo(ts:number){const d=Date.now()-ts;const m=Math.floor(d/60000);if(m<1)return'刚刚';if(m<60)return m+'分钟前';const h=Math.floor(m/60);if(h<24)return h+'小时前';return Math.floor(h/24)+'天前';}
function render(c?:string):string{if(!c)return'';try{return nh(JSON.parse(c))}catch{return''}}
function nh(n:any):string{if(!n)return'';if(n.text!==undefined){let t=eh(n.text);if(n.bold)t='<strong>'+t+'</strong>';if(n.italic)t='<em>'+t+'</em>';if(n.highlight)t='<mark>'+t+'</mark>';return t}if(n.content){const i=n.content.map(nh).join('');switch(n.type){case'doc':return i;case'paragraph':return'<p>'+i+'</p>';case'heading':return'<h'+(n.attrs?.level||1)+'>'+i+'</h'+(n.attrs?.level||1)+'>';case'bulletList':return'<ul>'+i+'</ul>';case'orderedList':return'<ol>'+i+'</ol>';case'listItem':return'<li>'+i+'</li>';default:return i}}return''}
function eh(s:string){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
