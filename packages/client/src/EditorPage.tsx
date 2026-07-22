import { useState,useEffect,useCallback,useRef } from 'react';
import { useParams,useNavigate } from 'react-router-dom';
import { useEditor,EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import { Highlight } from '@tiptap/extension-highlight';
import { api,saveDoc,syncOffline } from './api';
import ShareModal from './ShareModal';
import { ArrowLeft,Bold,Heading1,Heading2,Heading3,List,ListOrdered,Save,Share2,Trash2,Clock,Users,ChevronLeft,ChevronRight,Search,X,Lock,Unlock,Tag,Edit3,Wifi,WifiOff,FolderOpen,Download,Upload } from 'lucide-react';
import { ta,render,toMd,ec,dc } from './editor-utils';
const FZ=['12px','14px','16px','18px','20px','24px','28px'];

export default function EditorPage({user}:{user:any}){
  const{id}=useParams<{id:string}>();const did:number|string=(id&&id.startsWith('offline_'))?id:Number(id);const nav=useNavigate();
  const[doc,sD]=useState<any>(null);const[ld,sL]=useState(true);const[sv,sSv]=useState(false);const[sa,sSa]=useState<number|null>(null);const[er,sE]=useState('');const[ss,sSs]=useState(false);const[fs,sFs]=useState('16px');const[wc,sW]=useState(0);const[sf2,sSf]=useState(false);const[ft,sFt]=useState('');const[fn2,sFn]=useState(0);const[fi,sFi]=useState(0);const[tg,sT]=useState('');const[ie,sI]=useState(false);const[ep,sEp]=useState('');const[ed,sEd]=useState(false);const[on,sOn]=useState(navigator.onLine);const[ol,sOl]=useState(0);const[fds,sFs2]=useState<any[]>([]);const[cf,sCf]=useState<number|null>(null);const[sfp,sSp]=useState(false);
  const st=useRef<any>(null);const ls=useRef('');const mr=useRef<any[]>([]);const fir2=useRef(0);const iO=doc?.ownerId===user.id||(typeof doc?.id==='string'&&(doc?.id as string).startsWith('offline_'));

  const editor=useEditor({extensions:[StarterKit.configure({heading:{levels:[1,2,3]},bulletList:{keepMarks:true},orderedList:{keepMarks:true}}),Highlight,Placeholder.configure({placeholder:'开始写作...'}),CharacterCount.configure({})],editable:ed&&iO,onUpdate:({editor:e2})=>{sW(e2.storage.characterCount.characters());if(st.current)clearTimeout(st.current);st.current=setTimeout(()=>aU(e2),1500)},editorProps:{attributes:{class:'tiptap prose prose-sm max-w-none focus:outline-none min-h-[60vh]',style:'font-size:'+fs}}});

  useEffect(()=>{const g=()=>{sOn(navigator.onLine);if(navigator.onLine){syncOffline();sOl(0)}};window.addEventListener('online',g);window.addEventListener('offline',g);return()=>{window.removeEventListener('online',g);window.removeEventListener('offline',g)}},[]);
  useEffect(()=>{if(editor)editor.setEditable(ed&&iO)},[ed,editor,iO]);
  useEffect(()=>{api.folders.list().then(r=>r.ok&&sFs2(r.folders)).catch(()=>{})},[]);
  useEffect(()=>{(async()=>{try{const r=await api.docs.get(did);sD(r.doc);sCf(r.doc.folderId||null);sI(!!r.doc.isEncrypted);sT(r.doc.tags||'');if(r.doc.isEncrypted){const pw=prompt('此文档已加密，输入密码：');if(!pw){sE('需要密码');sL(false);return}try{const d=await dc(r.doc.encryptedContent||r.doc.content,pw);if(editor){editor.commands.setContent(JSON.parse(d));ls.current=d}sEp(pw)}catch{sE('密码错误');sL(false);return}}else if(r.doc.content&&editor){try{editor.commands.setContent(JSON.parse(r.doc.content));ls.current=r.doc.content}catch{}}const k='dp-'+did;const sv2=localStorage.getItem(k);if(sv2){let t=0;const iv=setInterval(()=>{window.scrollTo(0,parseInt(sv2,10));if(++t>5)clearInterval(iv)},200)}const fs2=localStorage.getItem('df-'+did);if(fs2){sFs(fs2);if(editor)editor.view.dom.style.fontSize=fs2}try{const q=JSON.parse(localStorage.getItem('offline-saves')||'[]');sOl(q.length)}catch{}}catch(e:any){sE(e.message)}finally{sL(false)}})()},[did]);
  useEffect(()=>{if(editor&&doc&&!editor.isDestroyed&&!doc.isEncrypted&&doc.content){try{const p=JSON.parse(doc.content);if(p){editor.commands.setContent(p);ls.current=doc.content;setTimeout(()=>sW(editor.storage.characterCount.characters()),100)}}catch{}}},[editor,doc]);
  useEffect(()=>{const k='dp-'+did;const os=()=>{if(window.scrollY>50)localStorage.setItem(k,String(window.scrollY))};window.addEventListener('scroll',os,{passive:true});return()=>{os();window.removeEventListener('scroll',os)}},[did]);

  const aU=useCallback(async(e2?:any)=>{const e=e2||editor;if(!e||!did||!iO||!ed)return;let c=JSON.stringify(e.getJSON());if(ie&&ep)c=await ec(c,ep);if(c===ls.current)return;sSv(true);try{const r=await saveDoc(did,{content:c,title:doc?.title,tags:tg,isEncrypted:ie?1:0});ls.current=c;if(r.offline){sOl(x=>x+1)}else{sSa(Date.now())}}catch{}finally{sSv(false)}},[editor,did,doc,tg,ie,ep,iO,ed]);
  useEffect(()=>{function hk(e:KeyboardEvent){if((e.ctrlKey||e.metaKey)&&e.key==='f'){e.preventDefault();sSf(true)}if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();aU()}if((e.ctrlKey||e.metaKey)&&e.key==='e'){e.preventDefault();sEd(true)}}window.addEventListener('keydown',hk);return()=>window.removeEventListener('keydown',hk)},[aU]);

  function sT2(){if(!doc||!iO||!ed)return;try{saveDoc(did,{title:doc.title,tags:tg,isEncrypted:ie?1:0});sSa(Date.now())}catch{}}
  function sH(l:1|2|3){if(!ed)return;editor?.chain().focus().toggleHeading({level:l}).run()}
  function delF(){if(!confirm('确定删除？'))return;try{api.docs.delete(did);nav('/')}catch{}}
  function cFs(dir:number){const i=FZ.indexOf(fs);const n=(i+dir+FZ.length)%FZ.length;const s=FZ[n];sFs(s);if(editor)editor.view.dom.style.fontSize=s;localStorage.setItem('df-'+did,s)}
  function expD(){if(!editor)return;const m=toMd(editor.getJSON());const ct=m||editor.state.doc.textContent;const fn=(doc?.title||'文档')+'.md';if((window as any).NativeSave){(window as any).NativeSave.saveFile(btoa(unescape(encodeURIComponent(ct))),fn);return}const bl=new Blob([ct],{type:'text/plain'});const u=URL.createObjectURL(bl);const a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(u)}
  function impF(e:any){const f=e.target.files?.[0];if(!f||!editor)return;f.text().then((t:string)=>{const ps=t.split('\n').filter(Boolean).map((p:string)=>'<p>'+p+'</p>').join('');editor.commands.setContent(ps||'<p>'+t+'</p>');e.target.value='';aU(editor)})}
  function mvf(fid:number|null){sCf(fid);sSp(false);saveDoc(did,{folderId:fid})}
  const ch=useCallback(()=>{if(!editor)return;editor.chain().focus().unsetMark('highlight').run();sFn(0);sFi(0)},[editor]);
  const df=useCallback(()=>{if(!editor||!ft){ch();return}editor.chain().focus().unsetMark('highlight').run();const ct=editor.state.doc.textContent;const tm=ft.toLowerCase();const ms:{from:number;to:number}[]=[];let p2=0;while((p2=ct.toLowerCase().indexOf(tm,p2))!==-1){ms.push({from:p2+1,to:p2+tm.length+1});p2+=tm.length}if(ms.length===0){sFn(0);sFi(0);return}mr.current=ms;sFn(ms.length);sFi(1);fir2.current=1;editor.chain().setTextSelection({from:ms[0].from,to:ms[0].to}).toggleMark('highlight').scrollIntoView().run()},[editor,ft,ch]);
  function nf(dir:1|-1){if(!editor||mr.current.length===0)return;let n=fir2.current+dir;if(n<1)n=mr.current.length;if(n>mr.current.length)n=1;fir2.current=n;sFi(n);const m=mr.current[n-1];editor.chain().focus().unsetMark('highlight').run();editor.chain().setTextSelection({from:m.from,to:m.to}).toggleMark('highlight').scrollIntoView().run()}
  function tE(){if(!editor||!ed)return;if(ie){if(!confirm('取消加密？'))return;sI(false);sEp('')}else{const pw=prompt('设置加密密码（无法找回）：');if(!pw||pw.length<3)return;sI(true);sEp(pw);if(st.current)clearTimeout(st.current);aU(editor)}}

  if(ld)return<div className="flex items-center justify-center h-screen text-gray-400 text-sm">加载中...</div>;
  if(er)return(<div className="flex flex-col items-center justify-center h-screen gap-4"><p className="text-red-500 text-sm">{er}</p><button onClick={()=>nav('/')} className="px-4 py-2 bg-gray-100 rounded-xl text-sm">返回首页</button></div>);
  return(<div className="min-h-screen bg-gray-50 flex flex-col">
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-3xl mx-auto px-3 h-12 flex items-center gap-1 overflow-x-auto">
        <button onClick={()=>{if(ed){aU()}nav('/')}} className="p-2 rounded-lg hover:bg-gray-100 flex-shrink-0"><ArrowLeft size={18} className="text-gray-500"/></button>
        {iO&&ed?<>
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <button onClick={()=>editor?.chain().focus().toggleBold().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('bold')?'bg-blue-50 text-blue-600':'text-gray-500')}><Bold size={16}/></button>
          {([1,2,3]as const).map(l=>{const I=l===1?Heading1:l===2?Heading2:Heading3;return <button key={l} onClick={()=>sH(l)} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('heading',{level:l})?'bg-blue-50 text-blue-600':'text-gray-500')}><I size={16}/></button>})}
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <button onClick={()=>editor?.chain().focus().toggleBulletList().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('bulletList')?'bg-blue-50 text-blue-600':'text-gray-500')}><List size={16}/></button>
          <button onClick={()=>editor?.chain().focus().toggleOrderedList().run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('orderedList')?'bg-blue-50 text-blue-600':'text-gray-500')}><ListOrdered size={16}/></button>
          <button onClick={()=>editor?.chain().focus().toggleMark('highlight').run()} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(editor?.isActive('highlight')?'bg-yellow-100 text-yellow-600':'text-gray-500')} title="高亮"><span className="text-sm font-bold">H</span></button>
          <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0"/>
          <button onClick={()=>sSf(!sf2)} className={'p-2 rounded-lg hover:bg-gray-100 flex-shrink-0 '+(sf2?'bg-blue-50 text-blue-600':'text-gray-500')}><Search size={16}/></button>
        </>:<div className="flex items-center gap-2 ml-2">{!on&&<span className="flex items-center gap-1 text-xs text-orange-500"><WifiOff size={12}/>离线</span>}{ol>0&&on&&<span className="flex items-center gap-1 text-xs text-blue-500"><Wifi size={12}/>已联网</span>}</div>}
        <div className="flex-1"/>
        {iO&&ed&&<div className="hidden md:flex items-center gap-1">
          <button onClick={()=>cFs(-1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 text-xs font-bold">A⁻</button><span className="text-xs font-medium text-gray-600 min-w-[32px] text-center">{fs}</span><button onClick={()=>cFs(1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 text-xs font-bold">A⁺</button>
          <button onClick={expD} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500" title="导出"><Download size={16}/></button><label className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer" title="导入"><Upload size={16}/><input type="file" accept=".txt,.md,.markdown" onChange={impF} className="hidden"/></label>
          <button onClick={tE} className={'p-2 rounded-lg hover:bg-gray-100 '+(ie?'text-green-500':'text-gray-400')}>{ie?<Lock size={16}/>:<Unlock size={16}/>}</button>
          <span className="text-xs text-gray-400">{wc}字</span><span className="text-xs">{sv?<span className="text-orange-400">保存中</span>:sa?<span className="text-green-500 flex items-center gap-0.5"><Save size={10}/>已保存</span>:null}</span>
        </div>}
        {iO&&!ed&&<button onClick={()=>sEd(true)} className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600"><Edit3 size={14}/>编辑</button>}
        {iO&&ed&&<button onClick={()=>{aU();sEd(false)}} className="hidden md:flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50">完成</button>}
        {iO&&<div className="hidden md:flex items-center gap-1"><button onClick={()=>sSs(true)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Share2 size={16}/></button><button onClick={delF} className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 size={16}/></button></div>}
      </div>
      {iO&&ed&&<div className="md:hidden max-w-3xl mx-auto px-3 h-10 flex items-center gap-1 overflow-x-auto border-t border-gray-50">
        <button onClick={()=>cFs(-1)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 text-xs font-bold">A⁻</button><span className="text-xs font-medium text-gray-600 min-w-[28px] text-center">{fs}</span><button onClick={()=>cFs(1)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 text-xs font-bold">A⁺</button>
        <button onClick={expD} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><Download size={14}/></button><label className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"><Upload size={14}/><input type="file" accept=".txt,.md,.markdown" onChange={impF} className="hidden"/></label>
        <button onClick={tE} className={'p-1.5 rounded-lg hover:bg-gray-100 '+(ie?'text-green-500':'text-gray-400')}>{ie?<Lock size={14}/>:<Unlock size={14}/>}</button>
        <div className="w-px h-4 bg-gray-200 mx-0.5"/><span className="text-xs text-gray-400">{wc}字</span><span className="text-xs">{sv?<span className="text-orange-400">保存中</span>:sa?<span className="text-green-500">已保存</span>:null}</span>
        <div className="flex-1"/><button onClick={()=>{aU();sEd(false)}} className="flex items-center gap-1 px-3 py-1 border border-gray-200 rounded-xl text-xs text-gray-600 hover:bg-gray-50">完成</button>
        <button onClick={()=>sSs(true)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><Share2 size={14}/></button><button onClick={delF} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 size={14}/></button>
      </div>}
      {sf2&&ed&&<div className="max-w-3xl mx-auto px-3 py-2 border-t border-gray-100 flex items-center gap-2 bg-gray-50"><input type="text" placeholder="查找..." value={ft} onChange={e=>{sFt(e.target.value);df()}} onKeyDown={e=>{if(e.key==='Enter')df();if(e.key==='Escape'){sSf(false);ch()}}} autoFocus className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"/><span className="text-xs text-gray-400 flex-shrink-0">{fn2>0?fi+'/'+fn2:'无结果'}</span><button onClick={()=>nf(-1)} className="p-1 rounded hover:bg-gray-200"><ChevronLeft size={16}/></button><button onClick={()=>nf(1)} className="p-1 rounded hover:bg-gray-200"><ChevronRight size={16}/></button><button onClick={()=>{sSf(false);ch()}} className="p-1 rounded hover:bg-gray-200"><X size={16}/></button></div>}
    </header>
    <div className="bg-white border-b border-gray-50"><div className="max-w-3xl mx-auto px-4 py-3">
      {iO&&ed?(<div className="flex items-center gap-2"><input type="text" value={doc?.title||''} onChange={e=>sD({...doc,title:e.target.value})} onBlur={sT2} placeholder="无标题文档" className="flex-1 text-xl font-bold text-gray-800 outline-none bg-transparent placeholder-gray-300"/><div className="relative flex-shrink-0"><button onClick={()=>sSp(!sfp)} className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 text-xs text-gray-400"><FolderOpen size={14}/> {fds.find((f:any)=>f.id===cf)?.name||'无文件夹'}</button>{sfp&&<div className="absolute right-0 top-full mt-1 bg-white border rounded-xl shadow-lg p-1 z-50 min-w-[140px]"><button onClick={()=>mvf(null)} className={'block w-full text-left px-3 py-1.5 rounded-lg text-sm hover:bg-gray-100 '+(cf?'text-gray-600':'bg-blue-50 text-blue-600')}>📁 无文件夹</button>{fds.map((f:any)=><button key={f.id} onClick={()=>mvf(f.id)} className={'block w-full text-left px-3 py-1.5 rounded-lg text-sm hover:bg-gray-100 '+(f.id===cf?'bg-blue-50 text-blue-600':'text-gray-600')}>📁 {f.name}</button>)}</div>}</div></div>):(<div className="flex items-center gap-2"><h1 className="text-xl font-bold text-gray-800">{doc?.title||'无标题文档'}</h1>{iO&&cf&&<span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">📁 {fds.find((f:any)=>f.id===cf)?.name}</span>}</div>)}
      {iO&&ed&&<div className="flex items-center gap-2 mt-2"><Tag size={14} className="text-gray-400"/><input type="text" placeholder="标签，逗号分隔" value={tg} onChange={e=>sT(e.target.value)} onBlur={sT2} className="flex-1 text-xs text-gray-500 outline-none bg-transparent"/></div>}
      <div className="flex items-center gap-3 mt-1 text-xs text-gray-400"><span className="flex items-center gap-1"><Clock size={11}/> {doc?.updatedAt?ta(doc.updatedAt):''}</span>{doc?.visibility==='shared'&&<span className="flex items-center gap-1 text-green-500"><Users size={11}/>已共享</span>}{ie&&<span className="flex items-center gap-1 text-green-500"><Lock size={11}/>已加密</span>}{!iO&&<span className="text-orange-500">只读（来自{doc?.ownerName}）</span>}{ol>0&&<span className="flex items-center gap-1 text-orange-400">📦{ol}篇待同步</span>}</div>
    </div></div>
    <div className="flex-1 bg-white"><div className="max-w-3xl mx-auto px-4 py-6"><EditorContent editor={editor}/></div></div>
    {ss&&<ShareModal docId={did as number} user={user} onClose={()=>sSs(false)}/>}
  </div>);
}
