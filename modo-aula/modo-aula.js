/* Modo aula 1.3.1 | MIT | Sin dependencias ni comunicaciones de red. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ModoAula = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = '1.3.1';
  const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const html = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s ?? '').trim().replace(/\s+/g,' ');
  const date = () => new Date().toISOString();
  const csvEscape = x => {let v=String(x ?? ''); if (/^[\t\r\n ]*[=+@-]/.test(v) && typeof x !== 'number')v="'"+v; return '"'+v.replace(/"/g,'""')+'"';};
  const csv = rows => '\ufeff'+rows.map(r => r.map(csvEscape).join(';')).join('\r\n');
  const safeName = s => norm(s).slice(0,120);
  async function rosterText(file) {
    // Excel puede exportar CSV en UTF-8 o en la codificación local de Windows.
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(bytes);
    try {
      return new TextDecoder('utf-8', {fatal:true}).decode(bytes);
    } catch {
      return new TextDecoder('windows-1252').decode(bytes);
    }
  }
  function csvRows(s) {
    s = String(s).replace(/^\ufeff/,'');
    const first = s.split(/\r?\n/,1)[0];
    const delim = [';',',','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
    const rows=[]; let row=[], cell='', quote=false;
    for (let i=0;i<s.length;i++) {let c=s[i]; if (c==='"') { if (quote && s[i+1]==='"'){cell+='"';i++;} else quote=!quote; }
      else if(c===delim&&!quote){row.push(cell);cell='';} else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=c;}
    row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;
  }
  function namesFromRows(rows) {
    if(!rows.length)return [];
    const header=rows[0].map(x=>norm(x).toLocaleLowerCase('es'));
    let idx=header.findIndex(x=>['nombre','alumno','alumna','estudiante','name','nombre y apellidos','apellidos y nombre'].includes(x));
    if(idx<0)idx=0; else rows=rows.slice(1);
    return rows.map(r=>safeName(r[idx])).filter(Boolean);
  }
  function randomInt(max) {if(max<=1)return 0; if(typeof crypto !== 'undefined'&&crypto.getRandomValues){const a=new Uint32Array(1);const ceiling=Math.floor(4294967296/max)*max;do{crypto.getRandomValues(a)}while(a[0]>=ceiling);return a[0]%max;}return Math.floor(Math.random()*max);}
  function download(name,data,type){const blob=data instanceof Blob?data:new Blob([data],{type});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  const te=new TextEncoder(), td=new TextDecoder();
  function u16(n){return [n&255,(n>>>8)&255]} function u32(n){return [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]}
  function rd16(b,p){return b[p]|b[p+1]<<8;} function rd32(b,p){return (b[p]|b[p+1]<<8|b[p+2]<<16|b[p+3]<<24)>>>0;}
  const crcTable=(()=>{let a=[];for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;a[i]=c>>>0;}return a})();
  function crc32(b){let c=0xffffffff;for(let x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
  function zipStore(files){let locals=[],centers=[],offset=0;for(const [name,value] of Object.entries(files)){const fn=te.encode(name),data=typeof value==='string'?te.encode(value):value,c=crc32(data);const local=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(c),...u32(data.length),...u32(data.length),...u16(fn.length),...u16(0),...fn]);locals.push(local,data);centers.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(c),...u32(data.length),...u32(data.length),...u16(fn.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...fn]));offset+=local.length+data.length;}
    const centerSize=centers.reduce((a,b)=>a+b.length,0);const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(centers.length),...u16(centers.length),...u32(centerSize),...u32(offset),...u16(0)]);return new Blob([...locals,...centers,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  async function unzip(buf){const b=new Uint8Array(buf);let p=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(rd32(b,i)===0x06054b50){p=i;break;}if(p<0)throw Error('Archivo ZIP/XLSX no válido');const count=rd16(b,p+10),out={};let at=rd32(b,p+16);
    for(let i=0;i<count;i++){if(rd32(b,at)!==0x02014b50)throw Error('Directorio ZIP incorrecto');const method=rd16(b,at+10),comp=rd32(b,at+20),n=rd16(b,at+28),extra=rd16(b,at+30),comment=rd16(b,at+32),start=rd32(b,at+42),name=td.decode(b.slice(at+46,at+46+n));const lp=start+30+rd16(b,start+26)+rd16(b,start+28);let bytes=b.slice(lp,lp+comp);if(method===8){if(typeof DecompressionStream==='undefined')throw Error('Este navegador no permite abrir XLSX comprimidos sin conexión. Prueba con Chrome, Edge o Firefox actualizados.');let ds=new DecompressionStream('deflate-raw');bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer());}else if(method!==0)throw Error('Compresión XLSX no compatible');out[name]=bytes;at+=46+n+extra+comment;}
    return out;
  }
  const xmlEscape=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
  function excelCol(n){let out='';for(n++;n;n=Math.floor((n-1)/26))out=String.fromCharCode(65+(n-1)%26)+out;return out;}
  function xlsxBlob(sheets){const files={'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>',
    '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+'</Relationships>',
    'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${xmlEscape(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'};
    sheets.forEach((s,i)=>{const rows=s.rows.map((r,j)=>`<row r="${j+1}">`+r.map((v,k)=>{if(v===null||v===undefined)return '';const pos=excelCol(k)+(j+1);return typeof v==='number'&&Number.isFinite(v)?`<c r="${pos}"><v>${v}</v></c>`:`<c r="${pos}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(v)}</t></is></c>`;}).join('')+'</row>').join('');files[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;});return zipStore(files);
  }
  async function rowsFromXlsx(buffer){const z=await unzip(buffer);const parse=s=>new DOMParser().parseFromString(td.decode(s),'application/xml');const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';const tag=(node,name)=>Array.from(node?.getElementsByTagNameNS(ns,name)||[]);const shared=z['xl/sharedStrings.xml']?tag(parse(z['xl/sharedStrings.xml']),'si').map(si=>tag(si,'t').map(t=>t.textContent).join('')):[];
    const sheet=Object.keys(z).filter(x=>/^xl\/worksheets\/sheet\d+\.xml$/.test(x)).sort((a,b)=>Number(a.match(/\d+/)[0])-Number(b.match(/\d+/)[0]))[0];if(!sheet)throw Error('No se encontró una hoja de cálculo');const doc=parse(z[sheet]);const rows=tag(doc,'row').map(row=>{let cells=[];cells.sheetRow=Number(row.getAttribute('r'));tag(row,'c').forEach(cell=>{const ref=cell.getAttribute('r')||'A1',col=ref.match(/^[A-Z]+/)[0];let k=0;for(let ch of col)k=k*26+ch.charCodeAt(0)-64;k--;let value=cell.getAttribute('t')==='inlineStr'?tag(cell,'t').map(t=>t.textContent).join(''):tag(cell,'v')[0]?.textContent??'';if(cell.getAttribute('t')==='s')value=shared[Number(value)]??'';cells[k]=value;});return cells;});return rows;
  }
  async function namesFromXlsx(buffer){return namesFromRows(await rowsFromXlsx(buffer))}
  function summarize(state){const active=state.events.filter(e=>!e.void&&!e.nonEvaluable);const students=state.students.map(s=>{const participations=state.events.filter(e=>e.studentId===s.id&&!e.void);const valid=active.filter(e=>e.studentId===s.id);const answered=valid.filter(e=>e.outcome==='correct'||e.outcome==='incorrect');const correct=answered.filter(e=>e.outcome==='correct').length;const incorrect=answered.length-correct;const unanswered=valid.filter(e=>e.outcome==='unanswered').length;const percent=answered.length?100*correct/answered.length:null;const grade=answered.length>=state.config.minForGrade?+(10*correct/answered.length).toFixed(2):null;return {id:s.id,name:s.name,first:s.first,last:s.last,present:s.present,participations:participations.length,evaluable:valid.length,correct,incorrect,unanswered,answered:answered.length,percent,grade};});
    const topics=[...new Set(active.map(e=>e.topic||'General'))].map(topic=>{const all=active.filter(e=>(e.topic||'General')===topic);const answered=all.filter(e=>e.outcome!=='unanswered');const correct=answered.filter(e=>e.outcome==='correct').length;return {topic,participations:all.length,correct,incorrect:answered.length-correct,unanswered:all.length-answered.length,percent:answered.length?+(100*correct/answered.length).toFixed(1):null};});
    const allAnswered=active.filter(e=>e.outcome!=='unanswered');return {students,topics,global:{students:students.length,participated:students.filter(x=>x.participations>0).length,participations:state.events.filter(e=>!e.void).length,evaluable:active.length,correct:allAnswered.filter(e=>e.outcome==='correct').length,incorrect:allAnswered.filter(e=>e.outcome==='incorrect').length,unanswered:active.filter(e=>e.outcome==='unanswered').length,percent:allAnswered.length?+(100*allAnswered.filter(e=>e.outcome==='correct').length/allAnswered.length).toFixed(1):null}};
  }
  const eligible = s => s.present && (!s.excluded || s.override);
  const cleanCell = v => norm(String(v ?? '').replace(/[\u200B\u200E\u200F\u2060\uFEFF]/g,'').normalize('NFC'));
  const lower = v => cleanCell(v).toLocaleLowerCase('es');
  function rosterGroups(rows) {
    const header = (rows[0] || []).map(lower);
    if (!header.includes('curso') && !header.includes('participa')) return null;
    for (const col of ['nombre','curso','participa']) {
      if (!header.includes(col)) throw Error('Falta la columna '+col+' en el listado maestro');
    }
    const groups = new Map();
    for (const [i,row] of rows.entries()) {
      if (!i || !row.some(lower)) continue;
      const line = row.sheetRow || i+1;
      const cell = col => excelCol(header.indexOf(col)) + line;
      const get = col => cleanCell(row[header.indexOf(col)]);
      const group = get('curso'), first = get('nombre'), last = get('apellidos');
      const name = get('alias') || first;
      if (!first) throw Error(`${cell('nombre')}: falta el Nombre.`);
      if (!group) throw Error(`${cell('curso')}: falta el Curso.`);
      const flag = lower(get('participa')).replace(/_x000[9ad]_/gi,'').trim();
      if (!flag) throw Error(`${cell('participa')}: falta Participa. Elige Sí o No.`);
      if (!['sí','si','no','1','0','true','false'].includes(flag))
        throw Error(`${cell('participa')}: valor de Participa no reconocido. Elige Sí o No en el desplegable y guarda el archivo.`);
      const excluded = ['no','0','false'].includes(flag);
      if (!groups.has(group)) groups.set(group,[]);
      const students = groups.get(group);
      if (name.length>120 || students.some(s=>lower(s.name)===lower(name)))
        throw Error(`Fila ${line}: usa un alias único de hasta 120 caracteres en ${group}.`);
      students.push({name,first,last,excluded,present:!excluded});
    }
    if (!groups.size) throw Error('No se encontraron cursos con alumnado');
    return groups;
  }
  class Aula {
    constructor(options={}){this.groups=new Map();this.options={autoDraw:false,...options};this.state={version:VERSION,sessionId:uid(),createdAt:date(),endedAt:null,metadata:{group:'',app:'',activity:'',...options.metadata},config:{selection:'round',minForGrade:3,showStatistics:false,sound:false,autoDraw:!!options.autoDraw,...options.config},enabled:false,students:[],roundRemaining:[],currentStudentId:null,question:null,events:[]};this.host=null;this.shadow=null;this._turn=null;this._busy=false;this._animation=Promise.resolve();this.onChange=options.onChange||(()=>{});}
    emit(event){try{this.onChange({type:event,state:this.snapshot(),summary:this.summary()});}catch(e){console.error(e)}this.render();}
    snapshot(){return JSON.parse(JSON.stringify(this.state));}
    summary(){return summarize(this.state);}
    enable(v=true){this.state.enabled=!!v;this.emit('enabled');return this;}
    setMetadata(m){for(const k of ['group','app','activity'])if(k in m)this.state.metadata[k]=String(m[k]);this.emit('metadata');return this;}
    setConfig(c){if(c.selection&& !['round','random'].includes(c.selection))throw Error('Sorteo inválido');if(c.minForGrade!==undefined&&(!Number.isInteger(+c.minForGrade)||+c.minForGrade<1))throw Error('Mínimo inválido');Object.assign(this.state.config,c);this.emit('config');return this;}
    setStudents(names){if(this.state.events.length)throw Error('No se puede sustituir alumnado tras registrar respuestas; inicia una sesión nueva');this._turn=null;this.state.currentStudentId=null;let used=new Set();this.state.students=(Array.isArray(names)?names:[]).map(x=>typeof x==='string'?{name:x}:x).map(x=>({...x,id:uid(),name:safeName(x.name),present:x.present!==false && !x.excluded,override:false})).filter(x=>{const key=x.name.toLocaleLowerCase('es');if(!x.name||used.has(key))return false;used.add(key);return true;});this.resetRound();this.emit('students');return this;}
    addStudent(name){const n=safeName(name);if(!n)throw Error('Escribe un nombre');if(this.state.students.some(s=>s.name.toLocaleLowerCase('es')===n.toLocaleLowerCase('es')))throw Error('Ese nombre ya existe');this.state.students.push({id:uid(),name:n,present:true});this.resetRound();this.emit('students');return this;}
    editStudent(id,name){const s=this.state.students.find(s=>s.id===id);if(!s)throw Error('Alumno no encontrado');const n=safeName(name);if(!n||this.state.students.some(x=>x.id!==id&&x.name.toLocaleLowerCase('es')===n.toLocaleLowerCase('es')))throw Error('Nombre vacío o duplicado');s.name=n;this.emit('students');return this;}
    setPresent(id,present){const s=this.state.students.find(s=>s.id===id);if(!s)throw Error('Alumno no encontrado');if(present && s.excluded && !s.override)throw Error('Habilita primero la excepción');s.present=!!present;if(!s.present&&id===this.state.currentStudentId){this._turn=null;this.state.currentStudentId=null;}this.state.roundRemaining=this.state.roundRemaining.filter(x=>x!==id);if(present&&!this.state.roundRemaining.length)this.resetRound();this.emit('attendance');return this;}
    resetRound(){this.state.roundRemaining=this.state.students.filter(eligible).map(s=>s.id);this.emit('round');return this;}
    setQuestion(q,{draw=this.options.autoDraw}={}){if(this._busy)throw Error('Espera a que termine el sorteo');this._turn=null;if(this.state.endedAt)throw Error('Sesión finalizada');this.state.question=q?{id:String(q.id||uid()),text:String(q.text||''),topic:String(q.topic||'General')}:null;this.state.currentStudentId=null;this.emit('question');if(draw&&this.state.enabled&&this.state.question)return this.draw();return null;}
    // Only the active class is serialized. The rest of the day stays in memory.
    loadRoster(rows, master = false) {
      const groups = rosterGroups(rows);
      if (master && !groups) throw Error('Se requieren Curso y Participa');
      if (!groups) return this.setStudents(namesFromRows(rows));
      if (this._busy) throw Error('Espera al final del sorteo');
      if (this.groups.size || this.state.students.length || this.state.events.length) {
        if (!confirm('¿Sustituir toda la jornada? Guarda antes los resultados de cada curso.')) return;
      }
      this.options.beforeEnd?.();
      this.groups = new Map();
      for (const [group, students] of groups) {
        const session = new Aula({metadata:{...this.state.metadata,group}});
        session.state.config = {...this.state.config};
        session.state.enabled = this.state.enabled;
        session.setStudents(students);
        this.groups.set(group, session.state);
      }
      this.activate(this.groups.values().next().value);
    }
    activate(state) {
      this.state = state;
      this._turn = null;
      state.question = state.currentStudentId = null;
      this.emit('group');
    }
    selectGroup(group) {
      if (this._busy || !this.groups.has(group)) throw Error('No se puede cambiar de curso');
      if (group === this.state.metadata.group) return;
      this.options.beforeEnd?.();
      this.groups.set(this.state.metadata.group, this.state);
      this.activate(this.groups.get(group));
    }
    leaveDay() {
      if (this._busy) throw Error('Espera al final del sorteo');
      this.options.beforeEnd?.();
      this.groups.clear();
      this.activate(new Aula({metadata:this.options.metadata,autoDraw:this.options.autoDraw}).state);
    }
    setOverride(id, value) {
      const student = this.state.students.find(x => x.id === id);
      if (!student?.excluded) throw Error('Alumno no excluido');
      student.override = value;
      this.setPresent(id,value);
    }
    draw(manualId = null) {
      if (this.options.canDraw && !this.options.canDraw()) throw Error('Inicia una pregunta antes de sortear');
      if (this._busy) throw Error('Sorteo en curso');
      const s = this.state;
      if (!s.enabled || s.endedAt) throw Error('Activa una sesión no finalizada');
      const ids = s.students.filter(eligible).map(x => x.id);
      if (!ids.length) throw Error('No hay alumnado presente');
      if (manualId !== null && !ids.includes(manualId)) throw Error('Alumno no disponible');
      let pool = ids;
      if (s.config.selection === 'round') {
        s.roundRemaining = s.roundRemaining.filter(id => ids.includes(id));
        if (!s.roundRemaining.length) s.roundRemaining = [...ids];
        pool = s.roundRemaining;
      }
      const picked = manualId ?? pool[randomInt(pool.length)];
      if (s.config.selection === 'round') s.roundRemaining = pool.filter(id => id !== picked);
      s.currentStudentId = picked;
      this._turn = {id:uid(),studentId:picked,questionId:s.question?.id,manual:manualId!==null};
      this._busy = !!this.shadow && !this._turn.manual;
      this._settingsOpen = false;
      this.emit('draw');
      this._animation = this._busy ? this.animate(picked) : Promise.resolve();
      return {...s.students.find(x=>x.id===picked),turnId:this._turn.id};
    }
    async animate(id) {
      const root = this.shadow;
      const overlay = root.querySelector('.overlay');
      const track = root.querySelector('.reel');
      const stop = root.querySelector('#stopDraw');
      const winner = this.state.students.find(x=>x.id===id).name;
      const names = this.state.students.filter(eligible).map(x=>x.name);
      const interval = {slow:240,normal:125,fast:65}[this.state.config.speed] || 125;
      const random = () => names[randomInt(names.length)];
      const fill = items => {
        track.innerHTML = items.map(n=>`<div class="reel-item"><span>${html(n)}</span></div>`).join('');
        // Ajustar cada alias largo sin reducir los demás.
        const width = track.clientWidth - 20;
        const sizes = [...track.children].map(row => row.firstChild.scrollWidth);
        [...track.children].forEach((row,i) => {
          if (sizes[i] > width) row.style.fontSize = (width / sizes[i]) + 'em';
        });
      };
      overlay.hidden = false;
      overlay.setAttribute('aria-hidden','false');
      root.querySelector('.panel').inert = true;
      if (this.state.config.sound) {
        try {
          const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.frequency.value=660; gain.gain.value=.025;
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(); osc.stop(ctx.currentTime+.085); osc.onended=()=>ctx.close();
        } catch {}
      }
      try {
        const sequence = Array.from({length:24},random);
        fill([...sequence,sequence[0]]);
        const spin = track.animate([{transform:'translateY(0)'},{transform:'translateY(-2400%)'}],
                                   {duration:24*interval,iterations:Infinity});
        if (this.state.config.manualStop) {
          stop.hidden = false;
          stop.focus();
          await new Promise(resolve => stop.onclick = resolve);
          stop.hidden = true;
        } else await new Promise(resolve=>setTimeout(resolve,1300));
        // Continue from the visible fractional row, matching the initial velocity.
        const position = (spin.currentTime || 0) / interval % 24;
        const start = Math.floor(position);
        const offset = position - start;
        const count = Math.round(700/interval);
        const tail = Array.from({length:count},(_,i)=>sequence[(start+i)%24]);
        spin.cancel();
        fill([...tail,winner]);
        const brake = track.animate([{transform:`translateY(-${offset*100}%)`},
          {transform:`translateY(-${count*100}%)`}],
          {duration:1400,easing:'cubic-bezier(.3,.6,.6,1)',fill:'forwards'});
        await brake.finished;
        overlay.querySelector('.hint').textContent = '¡'+winner+'!';
        await new Promise(resolve=>setTimeout(resolve,320));
      } finally {
        overlay.hidden = true;
        this._busy = false;
        this.emit('drawComplete');
      }
    }
    currentTurn(){return this._turn?{...this._turn}:null;}
    isDrawing(){return this._busy;}
    async sortear(){if(!this.state.enabled||this.state.endedAt)return null;const student=this.draw();await this._animation;return student;}
    async nuevaPregunta(question,{sortear=this.options.autoDraw}={}){if(this.state.endedAt)return null;this.setQuestion(question,{draw:false});return sortear?this.sortear():null;}
    registrarResultado({correcto,resultado,turnId,respuesta='',noEvaluable=false}={}){if(!this.state.enabled||this.state.endedAt)return null;if(!turnId||turnId!==this._turn?.id)throw Error('Turno inexistente o desactualizado');return this.record(resultado??(correcto===true?'correct':correcto===false?'incorrect':'unanswered'),{nonEvaluable:noEvaluable,response:respuesta});}
    mostrarEstadisticas(){this._settingsOpen=true;this.setConfig({showStatistics:true});}
    record(outcome,{nonEvaluable=false,response=''}={}){if(this._busy)throw Error('Sorteo en curso');if(!this.state.enabled)throw Error('Modo aula desactivado');if(this._turn&&this.state.events.some(e=>e.turnId===this._turn.id&&!e.void))throw Error('Turno ya registrado: rectifica en el historial');if(!['correct','incorrect','unanswered'].includes(outcome))throw Error('Resultado inválido');if(!this.state.currentStudentId||!this.state.question)throw Error('Necesitas una pregunta y un alumno seleccionado');if(this.state.endedAt)throw Error('Sesión finalizada');const event={id:uid(),app:this.options.metadata?.app||this.state.metadata.app,manual:!!this._turn?.manual,turnId:this._turn?.id||uid(),response:String(response),timestamp:date(),studentId:this.state.currentStudentId,questionId:this.state.question.id,question:this.state.question.text,topic:this.state.question.topic,outcome,void:false,nonEvaluable:!!nonEvaluable};this.state.events.push(event);this.emit('record');return event;}
    updateEvent(id,changes){const e=this.state.events.find(e=>e.id===id);if(!e)throw Error('Registro inexistente');if(this.state.endedAt)throw Error('La sesión está finalizada');for(const k of ['outcome','void','nonEvaluable'])if(k in changes){if(k==='outcome'&&!['correct','incorrect','unanswered'].includes(changes[k]))throw Error('Resultado inválido');e[k]=changes[k];}this.emit('correction');return this;}
    end(){this.options.beforeEnd?.();this.state.endedAt=date();this.emit('end');return this;}
    newSession({keepStudents=true}={}){const prev=this.state,students=keepStudents?prev.students.map(x=>({...x,override:false})):[];this._turn=null;this.state={...prev,sessionId:uid(),createdAt:date(),endedAt:null,students:[],roundRemaining:[],currentStudentId:null,question:null,events:[]};this.setStudents(students);this.emit('newSession');return this;}
    serialize(){return JSON.stringify(this.state,null,2);}
    restore(json){const s=typeof json==='string'?JSON.parse(json):json;if(!s||!Array.isArray(s.students)||!Array.isArray(s.events)||!s.config||!s.metadata||!Array.isArray(s.roundRemaining))throw Error('Sesión inválida');if(!['1.0.0','1.1.0','1.1.1',VERSION].includes(s.version))throw Error('Versión de sesión no compatible');if(this.options.hostEvaluation && s.metadata.app && s.metadata.app!==this.options.metadata.app && !s.shared)throw Error('La sesión pertenece a otra aplicación');
      if(this.groups.size && s.metadata.group!==this.state.metadata.group)throw Error('Selecciona antes el curso de la sesión');
      this.state=JSON.parse(JSON.stringify(s));this.state.version=VERSION;this._turn=null;if(this.options.hostEvaluation)this.state.currentStudentId=null;this.emit('restore');return this;}
    exportCSV(){const t=this.tables();return csv(t.individual)+'\r\n\r\n'+csv(t.detail)+'\r\n\r\n'+csv(t.topics)+'\r\n\r\n'+csv(t.global);}
    tables(){const s=this.summary(),meta=this.state.metadata,common=[this.state.createdAt,meta.group,meta.app,meta.activity];return {
      individual:[['Fecha inicio','Grupo','Aplicación','Actividad','Alumno','Presente','Participaciones','Evaluables','Aciertos','Errores','Sin responder','Respondidas','Porcentaje de acierto','Nota orientativa (0-10)','Nombre','Apellidos'],...s.students.map(x=>[...common,x.name,x.present?'Sí':'No',x.participations,x.evaluable,x.correct,x.incorrect,x.unanswered,x.answered,x.percent??'',x.grade??'',x.first||'',x.last||''])],
      detail:[['Fecha inicio','Grupo','Aplicación','Actividad','Momento respuesta','Alumno','ID pregunta','Pregunta','Temática','Respuesta','Resultado','Anulada','No evaluable','Selección'],...this.state.events.map(e=>[common[0],meta.group,e.app||meta.app,meta.activity,e.timestamp,this.state.students.find(s=>s.id===e.studentId)?.name||'(eliminado)',e.questionId,e.question,e.topic,e.response||'',({'correct':'Acierto','incorrect':'Error','unanswered':'Sin responder'})[e.outcome],e.void?'Sí':'No',e.nonEvaluable?'Sí':'No',e.manual?'Directa':'Sorteo'])],
      topics:[['Fecha inicio','Grupo','Aplicación','Actividad','Temática','Participaciones evaluables','Aciertos','Errores','Sin responder','Porcentaje'],...s.topics.map(x=>[...common,x.topic,x.participations,x.correct,x.incorrect,x.unanswered,x.percent??''])],
      global:[['Fecha inicio','Fecha fin','Grupo','Aplicación','Actividad','Alumnos','Alumnos participantes','Participaciones','Evaluables','Aciertos','Errores','Sin responder','Porcentaje'],[this.state.createdAt,this.state.endedAt||'',meta.group,meta.app,meta.activity,s.global.students,s.global.participated,s.global.participations,s.global.evaluable,s.global.correct,s.global.incorrect,s.global.unanswered,s.global.percent??'']]};}
    exportXLSX(){const t=this.tables();return xlsxBlob([{name:'Resumen individual',rows:t.individual},{name:'Detalle',rows:t.detail},{name:'Por temática',rows:t.topics},{name:'Global',rows:t.global}]);}
    async importNamesFile(file){const name=(file?.name||'').toLowerCase();if(name.endsWith('.xlsx')){if(typeof DOMParser==='undefined')throw Error('XLSX requiere navegador');this.loadRoster(await rowsFromXlsx(await file.arrayBuffer()));}else{const txt=await rosterText(file);if(name.endsWith('.csv'))this.loadRoster(csvRows(txt));else this.setStudents(txt.split(/\r?\n/).map(x=>safeName(x)).filter(Boolean));}return this.state.students.length;}
    mount(target){if(typeof document==='undefined')throw Error('La interfaz requiere navegador');const el=typeof target==='string'?document.querySelector(target):target;if(!el)throw Error('Contenedor no encontrado');this.host=el;this.shadow=el.shadowRoot||el.attachShadow({mode:'open'});this.render();return this;}
    unmount(){if(this.shadow)this.shadow.innerHTML='';this.host=null;this.shadow=null;}

    courseControls() {
      if (!this.groups.size) return '';
      return `<label>Curso <select id="course">${[...this.groups.keys()].map(group=>
        `<option ${this.state.metadata.group===group?'selected':''}>${html(group)}</option>`).join('')}</select></label>`;
    }
    render(){if(!this.shadow)return;if(this._busy&&this.shadow.querySelector('.overlay:not([hidden])'))return;const s=this.state,summary=this.summary(),current=s.students.find(x=>x.id===s.currentStudentId),disabled=!s.enabled||!!s.endedAt||(this.options.canDraw&&!this.options.canDraw());
      const opened=Array.from(this.shadow.querySelectorAll('details')).map(x=>x.open);this.shadow.innerHTML=`<style>
      :host{display:block;color:var(--aula-text,#eaeedc);font:14px/1.45 system-ui,sans-serif;}*{box-sizing:border-box} .panel{background:var(--aula-green,#153e32);border:1px solid var(--aula-gold,#d6ae59);border-radius:14px;padding:14px;box-shadow:0 6px 20px #0002}h3{margin:0 0 8px;color:var(--aula-gold,#d6ae59);font-size:18px}h4{margin:12px 0 5px;color:var(--aula-gold,#d6ae59)}button,input,select{font:inherit}button{border:1px solid #c6a45e;background:#26594b;color:#fff;border-radius:7px;padding:7px 10px;cursor:pointer}button:disabled{opacity:.45;cursor:not-allowed}button:hover:not(:disabled){filter:brightness(1.13)}input,select{max-width:100%;border:1px solid #98a49a;border-radius:6px;padding:6px;background:#fff;color:#152720}input[type=checkbox]{accent-color:#d6ae59}.row{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:9px 0}.row>label{display:flex;align-items:center;gap:5px}label[hidden]{display:none}.row label:has(input[type=file]),.student{flex-wrap:wrap}.row input[type=file]{min-width:0}.row select{min-width:0}.muted{opacity:.79;font-size:12px}.selected{background:#275b4b;padding:9px;border-radius:8px}.selected strong{color:#ffe09b}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.scroll{max-height:220px;overflow:auto}.student{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff24;padding:4px 0;gap:8px}.student span{overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:12px}th,td{text-align:left;padding:5px;border-bottom:1px solid #ffffff30}th{color:var(--aula-gold,#d6ae59)}.tiny{padding:3px 6px;font-size:12px}.bad{border-color:#b77171} .overlay{position:fixed;inset:0;z-index:2147483640;background:#0009;display:grid;place-items:center}.overlay[hidden]{display:none}.slot{background:#133a2e;border:3px solid var(--aula-gold,#d6ae59);border-radius:18px;text-align:center;width:min(94vw,1100px);max-height:96dvh;overflow:auto;padding:clamp(12px,3vw,42px);overflow-wrap:anywhere;box-shadow:0 20px 70px #0009}
      .slot h3{margin:0 0 0.5em;font-size:clamp(23px,4vw,54px);line-height:1.15;color:white}
      .slot .hint,#stopDraw{font-size:clamp(18px,2.4vw,34px);line-height:1.3}
      #stopDraw{margin-top:12px;padding:.4em 1em;background:#ffe1a1;color:#133a2e;font-weight:bold}
      .reel{height:100%}
      .window{height:clamp(76px,22dvh,210px);overflow:hidden;border:2px solid #e7c675;border-radius:8px;background:#fff7d4;color:#173b30;font-weight:800;font-size:clamp(32px,min(7vw,14dvh),108px);line-height:1.1;box-shadow:inset 0 0 12px #0003}.reel-item{height:100%;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8px}.hint{margin-top:9px;color:#ffe1a1}details{margin-top:12px}summary{cursor:pointer;color:var(--aula-gold,#d6ae59);font-weight:600}.success{color:#99edb4}.bar{height:1px;background:#ffffff30;margin:13px 0}.notice{font-size:12px;color:#ffdd91} .row>*{min-width:0;overflow-wrap:anywhere}.settings{grid-template-columns:minmax(0,1fr);position:fixed;inset:0;z-index:2147483639;background:#0008;display:grid;place-items:center;padding:12px}.settings[hidden]{display:none}.settings-body{background:var(--aula-green,#153e32);border:1px solid var(--aula-gold,#d6ae59);border-radius:14px;padding:18px;width:min(760px,100%);min-width:0;max-height:90vh;overflow:auto}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
      ${this.options.compact?'.panel{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:6px 10px;border-radius:10px}.panel>.row{margin:0}.panel h3{margin:0;font-size:15px}':''}
      ${this.options.hostEvaluation?'#correct,#incorrect,#unanswered,#nonEvaluable,#nonEvaluable+span{display:none} label:has(#nonEvaluable){display:none}':''}
      </style><section class="panel"><div class="row" style="justify-content:space-between"><h3>🎓 Modo aula <span class="muted">v${VERSION}</span></h3>${this.courseControls()}<label><input id="enabled" type="checkbox" ${s.enabled?'checked':''} ${s.endedAt?'disabled':''}> Activar</label></div>
      <div class="row"><span aria-live="polite">${s.enabled?(this._busy?'Sorteando…':current?'Responde: <strong>'+html(current.name)+'</strong>':'Alumno por sortear'):'Modo aula desactivado'}</span><button id="quickDraw" ${disabled||this._busy?'disabled':''}>${current?'Volver a sortear':'Sortear'}</button><button id="settingsOpen">Gestionar aula</button></div>
      <div class="settings" ${this._settingsOpen?'':'hidden'}><div class="settings-body" role="dialog" aria-modal="true" aria-label="Gestionar aula"><div class="row" style="justify-content:space-between"><h3>Gestionar aula</h3><button id="settingsClose">Cerrar</button></div>
      <div class="row"><label>Excel maestro <input id="master" type="file" accept=".xlsx,.csv"></label>
      <button id="clearDay">Borrar jornada</button></div>
      <div class="muted">Nombre, Apellidos, Alias, Curso y Participa (Sí/No). El guardado y la exportación incluyen solo el curso activo.</div>
      <div class="row"><label ${this.groups.size?"hidden":""}>Grupo <input id="group" value="${html(s.metadata.group)}" placeholder="3.º ESO A" size="12"></label><label>Actividad <input id="activity" value="${html(s.metadata.activity)}" size="16"></label></div>
      <div class="row"><label>Sorteo <select id="selection"><option value="round" ${s.config.selection==='round'?'selected':''}>Sin repetición por ronda</option><option value="random" ${s.config.selection==='random'?'selected':''}>Aleatorio puro</option></select></label><label><input id="autoDraw" type="checkbox" ${s.config.autoDraw?'checked':''}> Sorteo automático</label><label>Parada <select id="stopMode"><option value="auto">Automática</option><option value="manual" ${s.config.manualStop?'selected':''}>Manual</option></select></label>
      <label>Velocidad <select id="speed">${[['slow','Lenta'],['normal','Normal'],['fast','Rápida']].map(([value,label])=>`<option value="${value}" ${(s.config.speed||'normal')===value?'selected':''}>${label}</option>`).join('')}</select></label>
      <button id="resetRound" class="tiny">Reiniciar ronda</button><label><input type="checkbox" id="sound" ${s.config.sound?'checked':''}> Sonido</label></div>
      <div class="row"><label>Elección directa <select id="direct" ${disabled?'disabled':''}><option value="">Elige participante</option>${s.students.filter(eligible).map(x=>`<option value="${html(x.id)}">${html(x.name)}</option>`).join('')}</select></label>
      <button id="choose" disabled>Asignar sin sorteo</button></div>
      <div class="selected" aria-live="polite">${s.endedAt?'Sesión finalizada':current?'Responde: <strong>'+html(current.name)+'</strong>':'Alumno por sortear'}</div>
      <div class="row"><button id="draw" ${disabled?'disabled':''}>🎰 ${current?'Volver a sortear':'Sortear alumno'}</button><button id="correct" ${disabled||!current||!s.question?'disabled':''}>✓ Acierto</button><button id="incorrect" ${disabled||!current||!s.question?'disabled':''}>✕ Error</button><button id="unanswered" ${disabled||!current||!s.question?'disabled':''}>— Sin responder</button><label><input id="nonEvaluable" type="checkbox"> No evaluable</label></div>
      <div class="row"><label><input type="checkbox" id="showStats" ${s.config.showStatistics?'checked':''}> Mostrar estadísticas</label><button id="end" ${s.endedAt?'disabled':''}>Finalizar sesión</button><button id="newSession">Nueva sesión</button></div>
      ${s.config.showStatistics?`<div class="grid"><div><h4>Estadísticas del grupo</h4><div>${summary.global.participated}/${summary.global.students} alumnos han participado</div><div>Evaluables: ${summary.global.evaluable}; aciertos: ${summary.global.correct}; errores: ${summary.global.incorrect}; sin responder: ${summary.global.unanswered}</div><div>Acierto: ${summary.global.percent===null?'Sin datos':summary.global.percent+' %'}</div></div><div><h4>Calificación orientativa</h4><label>Mínimo de respuestas <input id="minGrade" type="number" min="1" max="100" value="${s.config.minForGrade}" style="width:65px"></label><div class="muted">Porcentaje calculado solo sobre respuestas correctas e incorrectas. Sin nota hasta alcanzar el mínimo.</div></div></div><div class="scroll"><table><thead><tr><th>Alumno</th><th>Part.</th><th>✓</th><th>✕</th><th>—</th><th>%</th><th>Nota</th></tr></thead><tbody>${summary.students.map(x=>`<tr><td>${html(x.name)}</td><td>${x.participations}</td><td>${x.correct}</td><td>${x.incorrect}</td><td>${x.unanswered}</td><td>${x.percent===null?'—':x.percent.toFixed(1)}</td><td>${x.grade===null?'—':x.grade.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>`:''}
      <details><summary>Alumnado (${s.students.filter(x=>x.present).length} presentes de ${s.students.length})</summary><div class="row"><input id="newName" placeholder="Nombre y apellidos"><button id="add">Añadir</button><label class="tiny">Importar TXT, CSV o XLSX <input id="import" type="file" accept=".txt,.csv,.xlsx" style="max-width:190px"></label></div><div class="scroll">${s.students.map(x=>`<div class="student"><label><input type="checkbox" ${x.excluded&&!x.override?'disabled':''} data-present="${html(x.id)}" ${x.present?'checked':''}> <span>${html(x.name)}</span></label>${x.excluded?`<label><input type="checkbox" data-override="${html(x.id)}" ${x.override?'checked':''}> Habilitar por esta sesión</label>`:''}<button class="tiny" data-edit="${html(x.id)}">Editar</button></div>`).join('')}</div><div class="muted">Desmarca a quien esté ausente. Nombres duplicados se omiten al importar.</div></details>
      <details><summary>Historial y rectificaciones (${s.events.length})</summary><div class="scroll"><table><thead><tr><th>Alumno / tema</th><th>Resultado</th><th>No eval.</th><th>Anular</th></tr></thead><tbody>${s.events.map(e=>`<tr><td>${html(s.students.find(x=>x.id===e.studentId)?.name||'?')}<div class="muted">${html(e.topic)} · ${html(e.app||s.metadata.app)}${e.manual?" · Directa":""} · ${html(e.questionId)}</div></td><td><select data-outcome="${html(e.id)}" ${s.endedAt?'disabled':''}>${[['correct','Acierto'],['incorrect','Error'],['unanswered','Sin responder']].map(([v,t])=>`<option value="${v}" ${v===e.outcome?'selected':''}>${t}</option>`).join('')}</select></td><td><input data-noneval="${html(e.id)}" type="checkbox" ${e.nonEvaluable?'checked':''} ${s.endedAt?'disabled':''}></td><td><input data-void="${html(e.id)}" type="checkbox" ${e.void?'checked':''} ${s.endedAt?'disabled':''}></td></tr>`).join('')}</tbody></table></div></details>
      <div class="bar"></div><div class="row"><button id="csv">Exportar CSV</button><button id="xlsx">Exportar Excel</button><button id="save">Guardar sesión JSON</button><label class="tiny">Recuperar sesión <input id="load" type="file" accept=".json" style="max-width:165px"></label></div><div id="message" role="status" class="notice"></div><div class="muted">Todo se procesa en este navegador. No se guarda ni envía automáticamente.</div></div></div></section>
      <div class="overlay" hidden aria-hidden="true"><div class="slot" role="dialog" aria-modal="true" aria-label="Sorteo de alumnado"><h3>🎰 ¿Quién responde?</h3><div class="window"><div class="reel"></div></div><button id="stopDraw" hidden>Parar ruleta</button><div class="hint">Sorteando…</div><span class="winner visually-hidden"></span></div></div>`;
      this.shadow.querySelectorAll('details').forEach((x,i)=>x.open=!!opened[i]);const $=sel=>this.shadow.querySelector(sel),action=(sel,fn)=>$(sel)?.addEventListener('click',()=>{try{fn()}catch(e){this.message(e.message)}}),msg=e=>this.message(e.message);
      $('#master').onchange = async e => {
        try { const file=e.target.files[0]; if(!file)return; e.target.value="";
          const rows=file.name.toLowerCase().endsWith('.xlsx')?await rowsFromXlsx(await file.arrayBuffer()):csvRows(await rosterText(file));
          this.loadRoster(rows, true);
        } catch(err){msg(err)}
      };
      $('#course')?.addEventListener('change',e=>{
        if(this.state.question && this.state.enabled && !confirm('¿Cerrar la partida y cambiar de curso?'))return this.render();
        this.selectGroup(e.target.value);
      });
      action('#clearDay',()=>{if(confirm('¿Borrar todos los cursos y resultados de esta jornada?'))this.leaveDay()});
      $('#stopMode').onchange=e=>this.setConfig({manualStop:e.target.value==='manual'});
      $('#speed').onchange=e=>this.setConfig({speed:e.target.value});
      $('#direct').onchange=e=>$('#choose').disabled=!e.target.value;
      action('#choose',()=>this.draw($('#direct').value));
      this.shadow.querySelectorAll('[data-override]').forEach(x=>x.onchange=()=>this.setOverride(x.dataset.override,x.checked));
      $('#autoDraw').addEventListener('change',e=>this.setConfig({autoDraw:e.target.checked}));$('#enabled').addEventListener('change',e=>this.enable(e.target.checked));$('#group').addEventListener('change',e=>this.setMetadata({group:e.target.value}));$('#activity').addEventListener('change',e=>this.setMetadata({activity:e.target.value}));$('#selection').addEventListener('change',e=>this.setConfig({selection:e.target.value}));$('#sound').addEventListener('change',e=>this.setConfig({sound:e.target.checked}));$('#showStats').addEventListener('change',e=>this.setConfig({showStatistics:e.target.checked}));$('#minGrade')?.addEventListener('change',e=>{try{this.setConfig({minForGrade:+e.target.value})}catch(err){msg(err)}});
      action('#settingsOpen',()=>{this._settingsOpen=true;this.render()});action('#settingsClose',()=>{this._settingsOpen=false;this.render()});action('#quickDraw',()=>this.draw());action('#resetRound',()=>this.resetRound());action('#draw',()=>this.draw());for(let result of ['correct','incorrect','unanswered'])action('#'+result,()=>this.record(result,{nonEvaluable:$('#nonEvaluable').checked}));
      action('#add',()=>this.addStudent($('#newName').value));$('#newName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();try{this.addStudent(e.target.value)}catch(err){msg(err)}}});
      this.shadow.querySelectorAll('[data-present]').forEach(x=>x.addEventListener('change',e=>this.setPresent(x.dataset.present,e.target.checked)));
      this.shadow.querySelectorAll('[data-edit]').forEach(x=>x.addEventListener('click',()=>{const s=this.state.students.find(a=>a.id===x.dataset.edit);const v=prompt('Editar nombre',s.name);if(v!==null)try{this.editStudent(s.id,v)}catch(e){msg(e)}}));
      for(const [attr,key] of [['data-outcome','outcome'],['data-noneval','nonEvaluable'],['data-void','void']])this.shadow.querySelectorAll('['+attr+']').forEach(x=>x.addEventListener('change',e=>{try{this.updateEvent(x.getAttribute(attr),{[key]:key==='outcome'?e.target.value:e.target.checked})}catch(err){msg(err)}}));
      $('#import').addEventListener('change',async e=>{try{if(this.state.events.length&&!confirm('Importar sustituirá el listado. Solo se permite antes de registrar resultados.'))return;await this.importNamesFile(e.target.files[0]);this.message('Alumnado importado')}catch(err){this.message(err.message)}});
      action('#end',()=>{if(confirm('¿Finalizar sesión? Podrás exportarla, pero no editar más resultados.'))this.end()});action('#newSession',()=>{if(confirm('¿Crear una nueva sesión? Exporta antes la actual si deseas conservarla.'))this.newSession()});
      action('#csv',()=>download('modo-aula-'+this.state.sessionId+'.csv',this.exportCSV(),'text/csv;charset=utf-8'));
      action('#xlsx',()=>download('modo-aula-'+this.state.sessionId+'.xlsx',this.exportXLSX()));
      action('#save',()=>download('modo-aula-sesion-'+this.state.sessionId+'.json',this.serialize(),'application/json'));
      $('#load').addEventListener('change',async e=>{try{const text=await e.target.files[0].text();if(confirm('¿Sustituir la sesión actual por la guardada?'))this.restore(text)}catch(err){this.message(err.message)}});
    }
    message(s){const el=this.shadow?.querySelector('#message');if(el)el.textContent=s;}
  }
  // Optional host integration. A game can end without ending the classroom session.
  function projectFeedback(feedback, next, correct) {
    // Mover el contenido original conserva fórmulas, dibujos y estilos sin duplicar identificadores.
    const dialog = document.createElement('dialog');
    dialog.className = 'aulaProjection';
    dialog.setAttribute('aria-label', correct ? 'Respuesta correcta' : 'Respuesta incorrecta');
    dialog.innerHTML = `<style>
      dialog.aulaProjection{width:min(94vw,1280px);max-width:96vw;max-height:92dvh;box-sizing:border-box;
        padding:clamp(12px,2vw,32px);border:0;border-top:9px solid ${correct?'#307348':'#b65620'};
        border-radius:20px;background:#fffef6;color:#18392c;box-shadow:0 20px 70px #0006}
      dialog.aulaProjection[open]{display:flex;flex-direction:column;gap:16px}
      .aulaProjection::backdrop{background:#071d19bd}
      .aulaProjection .aulaExplanation{font-size:clamp(21px,2.6vw,42px);line-height:1.45;overflow:auto;overflow-wrap:anywhere}
      .aulaProjection .aulaExplanation :is(b,strong):first-child{font-size:1.15em}
      .aulaProjection .aulaButtons{display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap}
      .aulaProjection .aulaButtons button{font-size:clamp(18px,1.9vw,30px);font-weight:700;
        padding:.45em .85em;border:1px solid #26594b;border-radius:10px;background:#26594b;color:white;cursor:pointer}
      .aulaProjection .aulaButtons button:first-child{background:white;color:#26594b}
    </style>
    <div class="aulaExplanation" tabindex="0"></div>
    <div class="aulaButtons"><button type="button" autofocus>Cerrar</button><button type="button"></button></div>`;
    const [dismiss, proceed] = dialog.querySelectorAll('button');
    proceed.textContent = next.textContent;
    dismiss.onclick = () => dialog.close();
    proceed.onclick = () => dialog.close('advance');
    dialog.onclose = () => {
      dialog.replaceWith(feedback);
      next.focus({preventScroll:true});
      if (dialog.returnValue === 'advance') next.click();
    };
    feedback.replaceWith(dialog);
    dialog.querySelector('.aulaExplanation').append(feedback);
    dialog.showModal();
  }

  function connectQuiz({metadata, mount, skip, status, lock, advance, finish, clearDraft, feedback, next}) {
    let pending = null;
    const active = () => aula.state.enabled && !aula.state.endedAt;
    const aula = new Aula({
      metadata, compact:true, hostEvaluation:true, autoDraw:false,
      canDraw: () => !!pending,
      beforeEnd() {
        if (aula.isDrawing()) throw Error('Espera al final del sorteo');
        close();
        finish();
      },
      onChange({type}) {
        if (type === 'draw') clearDraft?.();
        if (['enabled','restore','newSession','group'].includes(type)) {
          if (pending) clearDraft?.();
          if (!aula.state.endedAt) assign();
        }
        sync();
      }
    });
    function turn() {
      const t = aula.currentTurn();
      if (!pending || !t || t.questionId !== pending.id || aula.isDrawing()) return null;
      return aula.state.students.some(s => s.id === t.studentId && eligible(s)) ? t : null;
    }
    function sync() {
      const waiting = active() && !!pending;
      const ready = !!turn();
      skip.hidden = status.hidden = !waiting;
      skip.disabled = !ready;
      status.textContent = aula.isDrawing() ? 'Sorteando alumno…' :
        ready ? 'El alumno seleccionado ya puede responder.' : 'Pulsa «Sortear» para elegir quién responde.';
      if (pending) lock(waiting && !ready, aula.isDrawing());
    }
    function assign() {
      const q = active() ? pending : null;
      const draw = !!q && aula.state.config.autoDraw && aula.state.students.some(eligible);
      aula.setQuestion(q, {draw});
    }
    function question(q) {
      if (pending?.id === q.id) return;
      close();
      pending = q;
      if (active()) assign();
      sync();
    }
    function answer(id, resultado, respuesta = '') {
      if (!pending || pending.id !== id || aula.isDrawing()) return false;
      const t = turn();
      if (active() && !t) return false;
      pending = null;
      if (active()) {
        aula.registrarResultado({turnId:t.id, resultado, respuesta});
        // El simulador termina de pintar la explicación y el botón en este mismo turno.
        if (feedback && next && resultado !== 'unanswered') queueMicrotask(() => {
          if (active() && !pending && feedback.isConnected && !next.hidden && !next.disabled)
            projectFeedback(feedback, next, resultado === 'correct');
        });
      }
      sync();
      return true;
    }
    function close() {
      if (pending && active() && turn()) answer(pending.id, 'unanswered');
      pending = null;
      if (active()) aula.setQuestion(null, {draw:false});
      sync();
    }
    skip.addEventListener('click', () => {
      if (active() && pending && answer(pending.id, 'unanswered')) advance();
    });
    // Opt-in portal journeys keep just one live laboratory and no browser storage.
    if (window.parent !== window && location.protocol !== 'file:') {
      try {
        if (window.parent.location.origin === location.origin)
          window.parent.jmbJourney?.attach(window, aula, close);
      } catch { /* An unrelated embedding page has no access to the session. */ }
    }
    window.addEventListener('jmb:volver', event => {
      if (aula.isDrawing() || ((aula.state.students.length || aula.groups.size) &&
          !confirm('Al volver se cerrará la sesión local. ¿Has guardado los datos que quieres conservar?')))
        event.preventDefault();
    });
    aula.mount(mount);
    sync();
    return {aula, question, answer, close, canAnswer: () => !!pending && (!active() || !!turn())};
  }
  return {version:VERSION,connectQuiz,create:opts=>new Aula(opts),Aula,utils:{csvRows,namesFromRows,summarize,xlsxBlob,namesFromXlsx}};
});
