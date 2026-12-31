/* MediaTools - animations.js | hanya menambah elemen/class dekoratif, tidak menyentuh logika aplikasi */
(function(){
  'use strict';
  var d=document,h=d.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ready(f){d.readyState==='loading'?d.addEventListener('DOMContentLoaded',f):f()}
  ready(function(){
    if(reduce)return;
    h.classList.add('mx-js');

    /* Latar: 2 gradasi + 8 orb */
    var bg=d.createElement('div');bg.className='mx-bg';bg.setAttribute('aria-hidden','true');
    bg.innerHTML='<i class="g g1"></i><i class="g g2"></i>';
    for(var i=0;i<8;i++){
      var o=d.createElement('i');o.className='o';
      o.style.cssText='--x:'+(6+i*12)+'%;--s:'+(46+(i*17)%52)+'px;--d:'+(10+(i%3))+'s;--dl:-'+(i*1.4).toFixed(1)+'s;--dx:'+((i%2?1:-1)*(14+i*4))+'px';
      bg.appendChild(o);
    }
    d.body.appendChild(bg);

    /* Ripple */
    var SEL='.b,.go,.ib,.nav a,.tabs button,.hm-cta a,.chips button,.seg button,.tgrid button';
    d.addEventListener('pointerdown',function(e){
      var t=e.target.closest&&e.target.closest(SEL);
      if(!t||t.disabled)return;
      try{
        var r=t.getBoundingClientRect();
        if(getComputedStyle(t).position==='static')t.style.position='relative';
        t.classList.add('mx-rp');
        var s=d.createElement('span');s.className='mx-rip';s.setAttribute('aria-hidden','true');
        s.style.left=(e.clientX-r.left)+'px';s.style.top=(e.clientY-r.top)+'px';
        s.style.setProperty('--r',Math.max(6,Math.hypot(r.width,r.height)/10));
        t.appendChild(s);
        setTimeout(function(){s.remove()},600);
      }catch(_){}
    },{passive:true});

    /* Scroll reveal */
    if(!('IntersectionObserver' in window))return;
    var seen=new WeakSet();
    var io=new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(en.isIntersecting){en.target.classList.add('mx-in');io.unobserve(en.target)}
      });
    },{threshold:.12});
    function scan(){
      var vh=innerHeight;
      d.querySelectorAll('.card,.hm-f,.hm-steps li').forEach(function(el){
        if(seen.has(el)||el.offsetParent===null)return;
        seen.add(el);
        if(el.getBoundingClientRect().top>vh){el.classList.add('mx-rv');io.observe(el)}
      });
    }
    scan();
    addEventListener('hashchange',function(){setTimeout(scan,80)});
    d.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.nav a,.tabs button'))setTimeout(scan,80)},true);
  });
})();

/* Efek klik global: hanya dekorasi, tidak memicu/menghentikan event apa pun */
(function(){
  'use strict';
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var T='button,a[href],[role=tab],[role=switch],[role=button],label.b,label.drop,label.tg,summary,.hm-f,.chips>*,.seg>*,.tgrid>*,.sw>*,.fg>*';
  document.addEventListener('pointerdown',function(e){
    var t=e.target.closest&&e.target.closest(T);
    if(!t||t.disabled||t.getAttribute('aria-disabled')==='true')return;
    try{
      var f=document.createElement('div');f.className='mx-fx';f.setAttribute('aria-hidden','true');
      f.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
      f.appendChild(Object.assign(document.createElement('i'),{className:'r'}));
      var n=8,i,p,a,r;
      for(i=0;i<n;i++){
        p=document.createElement('i');p.className='p';
        a=(Math.PI*2*i/n)+Math.random()*.6;r=28+Math.random()*26;
        p.style.setProperty('--tx',Math.cos(a)*r+'px');p.style.setProperty('--ty',Math.sin(a)*r+'px');
        f.appendChild(p);
      }
      document.body.appendChild(f);
      setTimeout(function(){f.remove()},650);
      if(!t.matches('label.drop,summary,.hm-f')){
        t.classList.remove('mx-tap');void t.offsetWidth;t.classList.add('mx-tap');
        setTimeout(function(){t.classList.remove('mx-tap')},380);
      }
    }catch(_){}
  },{passive:true,capture:true});
})();

/* Toast: tampil 2 detik (hanya mengatur kapan class tampil dilepas, kode lama tidak diubah) */
(function(){
  'use strict';
  function init(){
    var t=document.getElementById('toast');if(!t||!window.MutationObserver)return;
    var k;
    new MutationObserver(function(){
      if(!t.classList.contains('s'))return;
      clearTimeout(k);
      k=setTimeout(function(){t.classList.remove('s')},2000);
    }).observe(t,{attributes:true,attributeFilter:['class'],childList:true,characterData:true,subtree:true});
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();

/* Kecepatan teks Brat Animasi: hanya mengatur durasi tampilan lewat variabel BDUR, tanpa menyentuh kode/API lama */
(function(){
  'use strict';
  function init(){
    var w=document.getElementById('baw');
    if(!w||typeof BDUR==='undefined')return;
    var sp=1,BASE=3000;
    var box=document.createElement('div');box.id='mx-spd';
    box.innerHTML='<label class="lb" for="mx-sp">Kecepatan teks · <span id="mx-spv">1×</span></label>'+
      '<div class="row" style="align-items:center"><button type="button" class="b" id="mx-sm" aria-label="Lebih lambat">−</button>'+
      '<input type="range" id="mx-sp" min="0.5" max="3" step="0.25" value="1" aria-label="Kecepatan teks">'+
      '<button type="button" class="b" id="mx-sf" aria-label="Lebih cepat">+</button></div>'+
      '<p class="hint" id="mx-sn" hidden style="margin:6px 0 0">Mengikuti durasi audio, kecepatan tidak bisa diatur.</p>';
    w.appendChild(box);
    var r=box.querySelector('#mx-sp'),v=box.querySelector('#mx-spv'),m=box.querySelector('#mx-sm'),f=box.querySelector('#mx-sf'),n=box.querySelector('#mx-sn');
    function audio(){try{return !!SN.mix}catch(e){return false}}
    function apply(){
      var a=audio();r.disabled=m.disabled=f.disabled=a;n.hidden=!a;
      if(a)return false;
      var t=Math.round(BASE/sp);
      if(BDUR!==t){BDUR=t;return true}
      return false;
    }
    function set(x){
      sp=Math.min(3,Math.max(.5,x));r.value=sp;v.textContent=String(sp).replace('.',',')+'×';
      apply();try{bUpd()}catch(e){}
    }
    r.addEventListener('input',function(){set(parseFloat(r.value))});
    m.addEventListener('click',function(){set(sp-.25)});
    f.addEventListener('click',function(){set(sp+.25)});
    /* kode lama mereset BDUR ke 3000 saat mode/audio berubah: terapkan ulang */
    setInterval(function(){if(!w.hidden)apply()},150);
    var go=document.getElementById('go');
    if(go)go.addEventListener('click',function(){if(!w.hidden)apply()},true);
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();

/* Pemilih warna custom: mengganti dialog warna bawaan, nilai tetap dikirim lewat event input/change pada <input type=color> asli */
(function(){
  'use strict';
  var PRE=['#8ACE00','#E53935','#2D78FF','#FF5C9E','#FFFFFF','#FFE45C','#000000','#FF9800','#9C27B0','#00BCD4','#4CAF50','#795548','#607D8B','#FF7043','#3F51B5','#E91E63','#009688','#FFC107'];
  var cur=null;
  function h2r(h,s,v){var f=function(n){var k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return[f(5),f(3),f(1)].map(function(x){return Math.round(x*255)})}
  function r2h(r,g,b){return'#'+[r,g,b].map(function(x){return('0'+x.toString(16)).slice(-2)}).join('').toUpperCase()}
  function hex2hsv(x){var m=/^#?([0-9a-f]{6})$/i.exec(x||'');if(!m)return[0,0,1];var n=parseInt(m[1],16),r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255,
    mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,h=0;
    if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
    return[h,mx?d/mx:0,mx]}
  function fire(inp,t){inp.dispatchEvent(new Event(t,{bubbles:true}))}

  function open(inp){
    if(cur)return;
    var orig=inp.value,hsv=hex2hsv(orig),H=hsv[0],S=hsv[1],V=hsv[2],raf=0,done=false;
    var el=document.createElement('div');el.className='mx-cp';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label',inp.getAttribute('aria-label')||'Pilih warna');
    el.innerHTML='<div class="mxc-bd"></div><div class="mxc-sh"><div class="mxc-gr"></div>'+
      '<div class="mxc-hd"><span class="mxc-pv"></span><b>Pilih warna<small class="mxc-rg"></small></b><input class="mxc-hx" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Kode warna"></div>'+
      '<div class="mxc-sv"><i class="mxc-th"></i></div><div class="mxc-hu"><i class="mxc-th"></i></div>'+
      '<div class="mxc-ps"></div><div class="mxc-ac"><button type="button" class="mxc-no">Batal</button><button type="button" class="mxc-ok">Pakai</button></div></div>';
    document.body.appendChild(el);cur=el;
    var sv=el.querySelector('.mxc-sv'),hu=el.querySelector('.mxc-hu'),ts=sv.firstChild,th=hu.firstChild,pv=el.querySelector('.mxc-pv'),hx=el.querySelector('.mxc-hx'),rg=el.querySelector('.mxc-rg'),ps=el.querySelector('.mxc-ps');
    var rgb=function(){return r2h.apply(null,h2r(H,S,V))};
    PRE.forEach(function(c){var b=document.createElement('button');b.type='button';b.style.background=c;b.dataset.c=c;b.setAttribute('aria-label',c);ps.appendChild(b)});

    function paint(skipHex){
      var c=rgb();
      sv.style.background='hsl('+H+',100%,50%)';
      pv.style.background=c;
      var w=sv.clientWidth,h=sv.clientHeight,hw=hu.clientWidth;
      ts.style.transform='translate3d('+(S*w)+'px,'+((1-V)*h)+'px,0)';
      th.style.transform='translate3d('+(H/360*hw)+'px,0,0)';
      if(!skipHex)hx.value=c;rg.textContent='RGB '+h2r(H,S,V).join(' · ');
      [].forEach.call(ps.children,function(b){b.classList.toggle('mxc-on',b.dataset.c===c)});
      clearTimeout(raf);raf=setTimeout(function(){raf=0;if(inp.value.toUpperCase()!==c){inp.value=c;fire(inp,'input')}},220);
    }
    function drag(box,fn){
      box.addEventListener('pointerdown',function(e){
        e.preventDefault();box.setPointerCapture(e.pointerId);box.classList.add('mxc-dr');fn(e);
        var mv=function(ev){fn(ev)},up=function(){box.classList.remove('mxc-dr');box.removeEventListener('pointermove',mv);box.removeEventListener('pointerup',up);box.removeEventListener('pointercancel',up)};
        box.addEventListener('pointermove',mv);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
      });
    }
    var cl=function(x){return Math.max(0,Math.min(1,x))};
    drag(sv,function(e){var r=sv.getBoundingClientRect();S=cl((e.clientX-r.left)/r.width);V=1-cl((e.clientY-r.top)/r.height);paint()});
    drag(hu,function(e){var r=hu.getBoundingClientRect();H=cl((e.clientX-r.left)/r.width)*360;paint()});
    ps.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var a=hex2hsv(b.dataset.c);H=a[0];S=a[1];V=a[2];paint()});
    hx.addEventListener('input',function(){var v=hx.value.trim();if(v[0]!=='#')v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v)){var a=hex2hsv(v);H=a[0];S=a[1];V=a[2];paint(true)}});

    function close(ok){
      if(done)return;done=true;clearTimeout(raf);
      var c=ok?rgb():orig;
      if(inp.value.toUpperCase()!==c.toUpperCase()){inp.value=c;fire(inp,'input');fire(inp,'change')}
      document.removeEventListener('keydown',key,true);
      el.classList.add('out');setTimeout(function(){el.remove();cur=null},230);
    }
    function key(e){if(e.key==='Escape'){e.preventDefault();close(false)}else if(e.key==='Enter'&&e.target!==hx.nextSibling){close(true)}}
    document.addEventListener('keydown',key,true);
    el.querySelector('.mxc-bd').addEventListener('click',function(){close(false)});
    el.querySelector('.mxc-no').addEventListener('click',function(){close(false)});
    el.querySelector('.mxc-ok').addEventListener('click',function(){close(true)});
    paint();requestAnimationFrame(function(){paint(true)});
  }

  document.addEventListener('click',function(e){
    var i=e.target;
    if(i&&i.matches&&i.matches('input[type=color]')&&!i.disabled){e.preventDefault();open(i)}
  },true);
})();

/* Unduh Slideshow TikTok/Instagram: membaca (pasif) balasan server yang sama, lalu menampilkan galeri foto dengan tombol unduh.
   Tidak mengubah request, endpoint, maupun fungsi lama; hanya memanggil getC() dan save() yang sudah ada. */
(function(){
  'use strict';
  var of=window.fetch;
  if(of){
    window.fetch=function(i){
      var p=of.apply(this,arguments);
      try{
        var u=typeof i==='string'?i:(i&&i.url)||'',d=u;
        try{d=decodeURIComponent(decodeURIComponent(u))}catch(e){try{d=decodeURIComponent(u)}catch(e2){}}
        if(/\/api\/snaptik|\/api\/ig/.test(d)){
          p.then(function(r){return r.clone().text()}).then(function(t){
            try{window.__mxRaw={k:/snaptik/.test(d)?'tiktok':'instagram',j:JSON.parse(t),ts:Date.now()}}catch(e){}
          }).catch(function(){});
        }
      }catch(e){}
      return p;
    };
  }
  var T0=0;
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#dgo'))T0=Date.now()},true);

  var BAD=/thumb|cover|avatar|icon|logo|poster|profile|music|author|dynamic/i;
  var ISIMG=function(s){return /\.(jpe?g|png|webp|heic|avif)(\?|#|$)/i.test(s)||/tplv-[^\/?]*(image|photo)/i.test(s)};
  function findImgs(j){
    var out=[],seen={};
    function add(s){if(typeof s!=='string'||!/^https?:\/\//i.test(s)||/\/thumb\?/.test(s))return;var k=s.split('?')[0];if(seen[k])return;seen[k]=1;out.push(s)}
    (function walk(n,key,d){
      if(d>8||n==null)return;
      if(typeof n==='string'){if(ISIMG(n)&&!BAD.test(key||''))add(n);return}
      if(Array.isArray(n)){n.forEach(function(x){walk(x,key,d+1)});return}
      if(typeof n==='object'){
        var lab=[n.type,n.label,n.text,n.name,n.title].filter(function(x){return typeof x==='string'}).join(' '),u=n.url||n.src||n.link||n.imageUrl;
        if(typeof u==='string'&&/image|photo|foto|slide|gambar/i.test(lab)&&!/video|mp4|audio|mp3/i.test(lab)&&!BAD.test(lab)){add(u);return}
        Object.keys(n).forEach(function(k){walk(n[k],k,d+1)});
      }
    })(j,'',0);
    return out;
  }
  function plat(){try{return view==='instagram'?'instagram':view==='tiktok'?'tiktok':''}catch(e){return ''}}
  function items(){
    var p=plat(),a=[];
    try{if(p==='instagram'&&last&&last.items)a=last.items.filter(function(x){return x.t==='image'&&x.u}).map(function(x){return x.u})}catch(e){}
    if(a.length>=2)return a;
    var r=window.__mxRaw;
    if(r&&r.k===p&&r.ts>=T0-50){var b=findImgs(r.j);if(b.length>=2)return b}
    return a;
  }
  function extOf(b){var t=(b&&b.type||'').toLowerCase();return t.indexOf('png')>-1?'.png':t.indexOf('webp')>-1?'.webp':t.indexOf('heic')>-1?'.heic':'.jpg'}
  function nm(n,b){var base='slideshow';try{base=(last&&last.name)||base}catch(e){}return base+'-'+n+extOf(b)}
  function esc2(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  function build(res,list){
    var p=plat(),T=p==='tiktok'?'TikTok':'Instagram',box=document.createElement('div');
    box.className='it mx-ss';
    box.innerHTML='<div class="t"><i data-lucide="images"></i><span>Unduh Slideshow '+T+'<small>'+list.length+' foto</small></span>'+
      '<button type="button" class="b mx-ssa"><i data-lucide="download"></i><span>Unduh semua</span></button></div>'+
      '<div class="mx-ssg">'+list.map(function(u,i){
        return '<div class="mx-ssi"><img class="mx-ssm" src="'+esc2(u)+'" alt="Foto '+(i+1)+'" loading="lazy" referrerpolicy="no-referrer">'+
          '<button type="button" class="b mx-ssd" data-n="'+(i+1)+'"><i data-lucide="download"></i><span>Unduh Foto '+(i+1)+'</span></button></div>';
      }).join('')+'</div>';
    box._u=list;
    var first=res.querySelector('.it');first?res.insertBefore(box,first):res.appendChild(box);
    /* sembunyikan hasil lama yang menggantikan slideshow (video gabungan / foto satuan); tombol MP3 tetap */
    [].forEach.call(res.querySelectorAll('.it:not(.mx-ss)'),function(el){
      if(p==='tiktok'?el.querySelector('video'):el.querySelector('img.m'))el.classList.add('mx-hide');
    });
    [].forEach.call(box.querySelectorAll('img.mx-ssm'),function(im){
      im.addEventListener('error',function(){
        if(im.dataset.f)return;im.dataset.f=1;
        im.src='/api/proxy?u='+encodeURIComponent(im.getAttribute('src'));
      });
    });
    try{ic()}catch(e){}
  }

  async function one(btn,u,n){
    var lbl=btn.querySelector('span'),old=lbl.textContent;btn.disabled=true;lbl.textContent='0%';
    try{
      var bl=await getC(u,function(x){lbl.textContent=Math.round(x*100)+'%'});
      await save(bl,nm(n,bl));lbl.textContent='Unduh lagi';btn.disabled=false;return true;
    }catch(err){
      if(err&&err.saveFail){toast(err.message)}
      else{try{if(!CAP())window.open(u,'_blank','noopener')}catch(e){}toast('Gagal mengunduh foto '+n+'. Coba lagi.')}
      lbl.textContent=old;btn.disabled=false;return false;
    }
  }
  document.addEventListener('click',async function(e){
    var res=document.getElementById('dres');if(!res||!e.target.closest)return;
    var box=e.target.closest('.mx-ss');if(!box||!res.contains(box))return;
    var d=e.target.closest('.mx-ssd'),a=e.target.closest('.mx-ssa');
    if(d){await one(d,box._u[+d.dataset.n-1],+d.dataset.n)}
    else if(a&&!a.disabled){
      var lbl=a.querySelector('span'),old=lbl.textContent,btns=box.querySelectorAll('.mx-ssd'),ok=0;
      a.disabled=true;
      for(var i=0;i<btns.length;i++){
        lbl.textContent=(i+1)+'/'+btns.length;
        if(await one(btns[i],box._u[i],i+1))ok++;
        await new Promise(function(r){setTimeout(r,350)});
      }
      lbl.textContent=ok===btns.length?'Unduh semua lagi':old;a.disabled=false;
      toast(ok+' dari '+btns.length+' foto tersimpan');
    }
  });

  function init(){
    var res=document.getElementById('dres');if(!res||!window.MutationObserver)return;
    function attempt(n){
      if(res.querySelector('.mx-ss')||res.querySelector('.err')||!res.firstElementChild)return;
      var l=items();
      if(l.length>=2){build(res,l);return}
      if(n<4)setTimeout(function(){attempt(n+1)},250*(n+1));
    }
    new MutationObserver(function(){attempt(0)}).observe(res,{childList:true});
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
