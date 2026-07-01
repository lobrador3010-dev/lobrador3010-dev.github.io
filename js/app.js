const PRICE_M={1:40,2:50,3:60,4:70,5:80,6:95,8:120,10:150,12:190,15:240,20:320,25:420};
const MAT={steel:{m:1.0,gas:'o2'},galv:{m:1.06,gas:'o2'},stainless:{m:1.4,gas:'n2'},alu:{m:1.3,gas:'n2'}};
const MARKUP=0.30, PIERCE=7, MINORDER=5000;
const $=id=>document.getElementById(id);
function fmt(n){return Math.round(n).toLocaleString('ru-RU')+' ₽';}
function calc(){
  const mat=$('mat').value, th=+$('th').value, len=+$('len').value||0, p=+$('pierce').value||0;
  const m=MAT[mat];
  const gasEl=$('gas');
  if(m.gas==='o2'){gasEl.className='gas-badge gas-o2';gasEl.textContent='Кислород (O₂)';}
  else{gasEl.className='gas-badge gas-n2';gasEl.textContent='Азот (N₂)';}
  const cut=len*PRICE_M[th]*m.m;
  const pierceC=p*PIERCE;
  let bend=0,weld=0;
  if($('bendOn').checked) bend=(+$('bend').value||0)*(+$('bendP').value||0);
  if($('weldOn').checked) weld=(+$('weld').value||0)*(+$('weldP').value||0);
  const sub=cut+pierceC+bend+weld;
  let total=sub*(1+MARKUP);
  const belowMin=total<MINORDER;
  if(belowMin) total=MINORDER;
  $('total').textContent=fmt(total);
  $('minnote').textContent=belowMin?'применён минимум заказа':'газ включён в стоимость реза';
  let rows=`<div class="b"><span>Рез · ${len} м × ${PRICE_M[th]} ₽/м${m.m!==1?' × '+m.m:''}</span><span>${fmt(cut)}</span></div>`;
  rows+=`<div class="b"><span>Врезки · ${p} × ${PIERCE} ₽</span><span>${fmt(pierceC)}</span></div>`;
  if(bend) rows+=`<div class="b"><span>Гибка</span><span>${fmt(bend)}</span></div>`;
  if(weld) rows+=`<div class="b"><span>Сварка</span><span>${fmt(weld)}</span></div>`;
  rows+=`<div class="b"><span>Наценка ${MARKUP*100}%</span><span>${fmt(sub*MARKUP)}</span></div>`;
  if(belowMin) rows+=`<div class="b min"><span>Минимум заказа</span><span>${fmt(MINORDER)}</span></div>`;
  $('brk').innerHTML=rows;
}
['mat','th','len','pierce','bend','bendP','weld','weldP'].forEach(id=>{
  $(id).addEventListener('input',calc); $(id).addEventListener('change',calc);
});
$('bendOn').addEventListener('change',e=>{$('bendBox').classList.toggle('on',e.target.checked);calc();});
$('weldOn').addEventListener('change',e=>{$('weldBox').classList.toggle('on',e.target.checked);calc();});
// FormSubmit: заявки уходят на эту почту. Первая отправка требует подтверждения
// (FormSubmit пришлёт письмо со ссылкой активации — нужно кликнуть один раз).
const FORM_ENDPOINT='https://formsubmit.co/ajax/s.panyushov@yandex.ru';

// «Оставить заявку» из калькулятора — переносит смету в форму контактов
$('orderBtn').addEventListener('click',()=>{
  const matTxt=$('mat').options[$('mat').selectedIndex].text;
  const spec=`Заявка с калькулятора лазерной резки:\n`+
    `• Материал: ${matTxt}\n`+
    `• Толщина: ${$('th').value} мм\n`+
    `• Длина реза: ${$('len').value} м\n`+
    `• Врезок: ${$('pierce').value}\n`+
    ($('bendOn').checked?`• Гибка: да\n`:``)+
    ($('weldOn').checked?`• Сварка: да\n`:``)+
    `• Предварительная стоимость: ${$('total').textContent}`;
  $('cMsg').value=spec;
  document.getElementById('contact').scrollIntoView({behavior:'smooth'});
  setTimeout(()=>$('cName').focus(),400);
});

// Отправка формы контактов через FormSubmit (AJAX), с фолбэком на mailto
const form=$('contactForm'), fstatus=$('formStatus');
function setStatus(msg,kind){fstatus.textContent=msg;fstatus.className='form-status'+(kind?' '+kind:'');}
['cName','cContact','cMsg'].forEach(id=>$(id).addEventListener('input',e=>e.target.classList.remove('invalid')));
form.addEventListener('submit',async e=>{
  e.preventDefault();
  let ok=true;
  ['cName','cContact','cMsg'].forEach(id=>{
    const el=$(id), bad=!el.value.trim();
    el.classList.toggle('invalid',bad); if(bad) ok=false;
  });
  if(!$('cConsent').checked) ok=false;
  if(!ok){setStatus('Заполните имя, контакт, задачу и отметьте согласие.','err');return;}
  const btn=$('sendBtn'); btn.disabled=true; setStatus('Отправляю…','');
  const payload={
    name:$('cName').value.trim(),
    contact:$('cContact').value.trim(),
    message:$('cMsg').value.trim(),
    _subject:'Заявка с сайта Цех.Софт',
    _template:'table'
  };
  try{
    const r=await fetch(FORM_ENDPOINT,{method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify(payload)});
    if(!r.ok) throw new Error('http '+r.status);
    setStatus('Заявка отправлена — отвечу в ближайшее время.','ok');
    form.reset();
  }catch(err){
    setStatus('Не удалось отправить через сайт — открываю почту…','err');
    const body=encodeURIComponent(`Имя: ${payload.name}\nКонтакт: ${payload.contact}\n\n${payload.message}`);
    window.location.href=`mailto:s.panyushov@yandex.ru?subject=${encodeURIComponent(payload._subject)}&body=${body}`;
  }finally{ btn.disabled=false; }
});

// Мобильное меню
const burger=$('burger'), navLinks=$('navLinks');
burger.addEventListener('click',()=>{
  const open=navLinks.classList.toggle('open');
  burger.setAttribute('aria-expanded',open);
});
navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
  navLinks.classList.remove('open'); burger.setAttribute('aria-expanded','false');
}));
calc();

/* ============================================================
   APS — демо-планировщик загрузки цеха (эвристика EDD)
   Состояние хранится в JS-переменных (без localStorage).
   ============================================================ */
(function(){
  const _=id=>document.getElementById(id);
  // Этапы строго по цепочке: Лазер → Гибка → Сварка
  const STAGES=[
    {key:'laser',label:'Лазер',op:'резка'},
    {key:'bend', label:'Гибка', op:'гибка'},
    {key:'weld', label:'Сварка',op:'сварка'}
  ];
  const COLORS=['#35c6f4','#34d399','#f59e0b','#a78bfa']; // цвет заказа по кругу
  const colorFor=i=>COLORS[i%COLORS.length];
  const DAY_START=8*60; // смена стартует в 08:00 (минуты от полуночи)

  // Демо-заказы: разные сроки и длительности — результат виден сразу
  let orders=[
    {name:'A', due:'12:30', laser:60, bend:40, weld:50},
    {name:'B', due:'11:00', laser:50, bend:35, weld:0 },
    {name:'C', due:'14:00', laser:40, bend:30, weld:35},
    {name:'D', due:'11:30', laser:70, bend:0,  weld:45}
  ];

  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // «ЧЧ:ММ» → минуты от старта смены (08:00). Некорректно/пусто → null (без срока)
  function dueToMin(s){
    const m=/^(\d{1,2}):(\d{2})$/.exec((s||'').trim());
    if(!m) return null;
    return (+m[1]*60 + +m[2]) - DAY_START;
  }
  // минуты от старта смены → «ЧЧ:ММ» на оси
  function minToClock(min){
    let t=DAY_START+Math.round(min);
    const h=Math.floor(t/60)%24, m=((t%60)+60)%60;
    return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
  }
  // длительность в человеко-читаемом виде
  function fmtDur(min){
    min=Math.max(0,Math.round(min));
    const h=Math.floor(min/60), m=min%60;
    return h ? (m? h+'ч '+m+'м' : h+'ч') : m+'м';
  }

  // --- Редактор заказов ---
  function renderRows(){
    const wrap=_('apsRows'); wrap.innerHTML='';
    orders.forEach((o,i)=>{
      const row=document.createElement('div');
      row.className='aps-order-row';
      row.innerHTML=
        `<div class="c-name"><span class="aps-flbl">Заказ</span><input data-f="name" value="${esc(o.name)}" placeholder="A"></div>`+
        `<div class="c-due"><span class="aps-flbl">Срок ЧЧ:ММ</span><input data-f="due" value="${esc(o.due)}" placeholder="15:00"></div>`+
        `<div class="c-laser"><span class="aps-flbl">Лазер, мин</span><input data-f="laser" type="number" min="0" value="${o.laser}" placeholder="0"></div>`+
        `<div class="c-bend"><span class="aps-flbl">Гибка, мин</span><input data-f="bend" type="number" min="0" value="${o.bend}" placeholder="0"></div>`+
        `<div class="c-weld"><span class="aps-flbl">Сварка, мин</span><input data-f="weld" type="number" min="0" value="${o.weld}" placeholder="0"></div>`+
        `<button class="del" type="button" title="Удалить заказ" aria-label="Удалить заказ">✕</button>`;
      row.querySelectorAll('input').forEach(inp=>{
        inp.addEventListener('input',()=>{
          const f=inp.dataset.f;
          orders[i][f]=(f==='name'||f==='due') ? inp.value : (+inp.value||0);
        });
      });
      row.querySelector('.del').addEventListener('click',()=>{ orders.splice(i,1); renderRows(); });
      wrap.appendChild(row);
    });
  }

  // --- Планировщик: жадная эвристика EDD ---
  function schedule(){
    const setup=Math.max(0,+_('apsSetup').value||0);
    // приоритет — по сроку (Earliest Due Date); без срока → в конец; стабильно по индексу
    const queue=orders.map((o,i)=>({o,idx:i,dueMin:dueToMin(o.due)}))
      .sort((a,b)=>{
        const da=a.dueMin==null?Infinity:a.dueMin, db=b.dueMin==null?Infinity:b.dueMin;
        return da-db || a.idx-b.idx;
      });
    // состояние станков
    const mc={}; STAGES.forEach(s=>mc[s.key]={free:0,last:null,start:null,end:null,busy:0,setups:0});
    const jobs=[];        // блоки для отрисовки: {stage, idx?, name?, color?, start, dur, isSetup}
    const finish=[];      // {idx,name,finish,dueMin}
    let setupsTotal=0;

    queue.forEach(({o,idx})=>{
      let ready=0;        // когда освободился сам заказ (предыдущая операция)
      let last=0;
      STAGES.forEach(s=>{
        const dur=Math.max(0,+o[s.key]||0);
        if(dur<=0) return;            // этап не используется — пропускаем, порядок цепочки сохранён
        const M=mc[s.key];
        const oldFree=M.free;
        const needSetup=(M.last!==null && M.last!==idx); // переналадка только между разными заказами
        const avail=oldFree+(needSetup?setup:0);
        const start=Math.max(ready,avail);
        if(needSetup){
          jobs.push({stage:s.key,start:oldFree,dur:setup,isSetup:true});
          M.setups++; setupsTotal++;
        }
        jobs.push({stage:s.key,idx,name:o.name,color:colorFor(idx),start,dur,isSetup:false});
        const end=start+dur;
        if(M.start===null) M.start=needSetup?oldFree:start;
        M.end=end; M.busy+=dur; M.free=end; M.last=idx;
        ready=end; last=end;
      });
      finish.push({idx,name:o.name,finish:last,dueMin:dueToMin(o.due)});
    });

    // makespan = когда закончится последняя операция
    let makespan=0; STAGES.forEach(s=>{ if(mc[s.key].end!=null) makespan=Math.max(makespan,mc[s.key].end); });
    // суммарный простой = по каждому станку: span − работа − переналадки
    let idleTotal=0;
    STAGES.forEach(s=>{
      const M=mc[s.key];
      if(M.start==null) return;
      const span=M.end-M.start;
      idleTotal+=Math.max(0, span - M.busy - M.setups*setup);
    });
    // срывы по сроку
    const lateSet=new Set();
    finish.forEach(r=>{ if(r.dueMin!=null && r.finish>r.dueMin) lateSet.add(r.idx); });

    return {jobs,makespan,idleTotal,setupsTotal,finish,lateSet};
  }

  // --- Отрисовка результата ---
  function render(){
    const d=schedule();
    const scale=Math.max(d.makespan,1);

    // KPI
    _('kpiMakespan').textContent=fmtDur(d.makespan);
    _('kpiIdle').textContent=fmtDur(d.idleTotal);
    _('kpiSetups').textContent=d.setupsTotal;
    const late=d.lateSet.size, ontime=d.finish.length-late;
    _('kpiDue').innerHTML=`<span class="ontime">${ontime}</span> / <span class="miss">${late}</span>`;

    // легенда по заказам (срыв — красная обводка маркера)
    _('apsLeg').innerHTML=orders.map((o,i)=>
      `<span><i style="background:${colorFor(i)}" class="${d.lateSet.has(i)?'miss':''}"></i>заказ ${esc(o.name)}</span>`).join('');

    // дорожки станков
    const g=_('apsGantt'); g.innerHTML='';
    STAGES.forEach(s=>{
      const lane=document.createElement('div'); lane.className='lane';
      const stageJobs=d.jobs.filter(j=>j.stage===s.key);
      if(!stageJobs.some(j=>!j.isSetup)) lane.classList.add('empty');
      let blocks='';
      stageJobs.forEach(j=>{
        const left=(j.start/scale*100).toFixed(2), w=Math.max(j.dur/scale*100,0).toFixed(2);
        if(j.isSetup){
          blocks+=`<div class="job setup" style="left:${left}%;width:${w}%" title="переналадка ${fmtDur(j.dur)}"></div>`;
        }else{
          const lt=d.lateSet.has(j.idx);
          blocks+=`<div class="job${lt?' late':''}" style="left:${left}%;width:${w}%;background:${j.color}" `+
                  `title="${esc(j.name)} · ${s.op} · ${fmtDur(j.dur)} · старт ${minToClock(j.start)}${lt?' · СРЫВ СРОКА':''}">${esc(j.name)} · ${s.op}</div>`;
        }
      });
      lane.innerHTML=`<div class="mc">${s.label}</div><div class="track">${blocks}</div>`;
      g.appendChild(lane);
    });

    // временная ось — динамические метки ЧЧ:ММ
    const ticks=5; let ax='';
    for(let k=0;k<=ticks;k++) ax+=`<span>${minToClock(scale*k/ticks)}</span>`;
    _('apsAxis').innerHTML=ax;
  }

  // --- События ---
  _('apsAdd').addEventListener('click',()=>{
    const n=orders.length;
    const name=n<26 ? String.fromCharCode(65+n) : 'З'+(n+1);
    orders.push({name, due:'', laser:30, bend:20, weld:20});
    renderRows();
  });
  _('apsBuild').addEventListener('click',render);

  // старт
  renderRows();
  render();
})();

/* ============================================================
   Лайтбокс скриншотов CRM — просмотр в нативном разрешении
   ============================================================ */
(function(){
  const box=document.getElementById('lightbox');
  if(!box) return;
  const img=document.getElementById('lbImg'),
        cap=document.getElementById('lbCap'),
        closeBtn=document.getElementById('lbClose');
  let lastFocus=null;

  function open(src,caption,trigger){
    lastFocus=trigger||null;
    img.src=src; img.alt=caption||''; cap.textContent=caption||'';
    box.classList.add('open');
    document.body.style.overflow='hidden';   // не скроллим фон
    closeBtn.focus();
  }
  function close(){
    box.classList.remove('open');
    img.src=''; document.body.style.overflow='';
    if(lastFocus) lastFocus.focus();
  }

  // клик по любому превью
  document.querySelectorAll('.shot .thumb').forEach(btn=>{
    btn.addEventListener('click',()=>open(btn.dataset.full,btn.dataset.cap,btn));
  });
  closeBtn.addEventListener('click',close);
  // клик по фону (но не по самой картинке) закрывает
  box.addEventListener('click',e=>{ if(e.target===box || e.target===cap) close(); });
  // Esc закрывает
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && box.classList.contains('open')) close(); });
})();
