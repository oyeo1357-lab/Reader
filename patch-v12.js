(function(){
'use strict';

/* ===== 1. 태그 여러 개 선택 ===== */
var tagOr=lsGet('rd_tagor')===1;
function tsel(){return L.tag?L.tag.split('\n'):[]}

var _match=matchBy;
matchBy=function(f,q,tag,fav,rec){
  if(!_match(f,q,'',fav,rec))return false;
  var s=tag?tag.split('\n'):[];
  function has(t){return (f.tags||[]).indexOf(t)>=0}
  if(!s.length)return true;
  return tagOr?s.some(has):s.every(has);
};

renderTags=function(){
  var box=$('ltags'),sx=box.scrollLeft,sy=box.scrollTop,ts=allTags();
  var sel=tsel().filter(function(t){return ts.indexOf(t)>=0}),cnt={};
  L.tag=sel.join('\n');
  L.files.forEach(function(f){
    var tg=f.tags||[];
    if(!tagOr&&!sel.every(function(t){return tg.indexOf(t)>=0}))return;
    tg.forEach(function(t){cnt[t]=(cnt[t]||0)+1});
  });
  box.innerHTML='';
  $('tgw').hidden=!ts.length;
  $('tgw').classList.toggle('open',!!L.tgo);
  $('ltx').textContent=L.tgo?'접기':'펼치기';
  function chip(text,on,fn){
    var b=document.createElement('button');
    b.className='chip'+(on?' on':'');
    b.textContent=text;
    b.onclick=fn;
    box.appendChild(b);
    return b;
  }
  if(sel.length)chip('✕ 해제 '+sel.length,false,function(){L.tag='';renderLib()});
  if(sel.length>1)chip(tagOr?'하나라도 포함 ⇄':'모두 포함 ⇄',false,function(){
    tagOr=!tagOr;lsSet('rd_tagor',tagOr?1:0);renderLib();
  });
  ts.forEach(function(t){
    var on=sel.indexOf(t)>=0;
    var b=chip('#'+t+' '+(cnt[t]||0),on,function(){
      var s=tsel(),k=s.indexOf(t);
      if(k>=0)s.splice(k,1);else s.push(t);
      L.tag=s.join('\n');
      renderLib();
    });
    if(!on&&!cnt[t])b.style.opacity='0.4';
  });
  box.scrollLeft=sx;box.scrollTop=sy;
};

var _renderLib=renderLib;
renderLib=function(){
  _renderLib();
  var s=tsel(),el=$('lcrumb').lastElementChild;
  if(s.length>1&&el)el.textContent=el.textContent.replace('#'+L.tag,
    s.map(function(t){return '#'+t}).join(tagOr?' 또는 ':' + '));
};

filterTag=function(t){
  if($('libp').hidden){clrFilt();L.tag=t;showLib();return}
  var s=tsel();
  if(s.indexOf(t)<0)s.push(t);
  L.tag=s.join('\n');
  renderLib();
};

/* ===== 2. 만화 보기 ===== */
var CK='',WT=null,wtT=null;
var css=document.createElement('style');
css.textContent=
'#app.comic #vp{padding:0}'+
'#app.comic #ct p{margin:0;height:var(--ph);display:flex;align-items:center;justify-content:center;break-inside:avoid}'+
'#app.comic #ct img{max-height:var(--ph)!important;margin:0 auto!important}'+
'#app.webtoon #vp{padding:0}'+
'#app.webtoon #ct{column-width:auto!important;column-count:auto!important;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch}'+
'#app.webtoon #ct p{margin:0;line-height:0}'+
'#app.webtoon #ct img{width:100%!important;max-height:none!important;margin:0!important;break-inside:auto}'+
'#cmg .gn{max-width:90%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:block}';
document.head.appendChild(css);

function comicKind(b){
  if(!b||!b.z||!b.z.files)return '';
  return ['ltr','rtl','webtoon'].filter(function(m){return b.z.files['META-INF/reader-comic-'+m]})[0]||'';
}

var _calc=calcLabels;
calcLabels=function(b){
  _calc(b);
  if(!comicKind(b))return;
  if(b.toc.every(function(t){return /^(\d+쪽|챕터 \d+)$/.test(t.title)})){
    b.lab.forEach(function(l){l.s='';l.n=null});
    b.epTot=0;
  }
  b.chs.forEach(function(c,i){
    var e=b.toc[b.chi[i]];
    if(e){c.title=e.title;c._tn=e.title;c.t0=e.title}
  });
};

var _start=startBook;
startBook=function(b,pos){
  CK=comicKind(b);
  $('app').classList.toggle('comic',CK==='ltr'||CK==='rtl');
  $('app').classList.toggle('webtoon',CK==='webtoon');
  WT=CK==='webtoon'?lsGet('rd_wt_'+b.key):null;
  _start(b,pos);
};

var _render=renderCh;
renderCh=async function(i,my){
  await _render(i,my);
  if(my!==tok||CK!=='webtoon')return;
  var r=WT&&WT.ch===i?WT.r:0;
  WT=null;
  ct.scrollTop=0;
  var imgs=Array.prototype.slice.call(ct.querySelectorAll('img'));
  Promise.all(imgs.map(function(m){return m.decode().catch(function(){})})).then(function(){
    if(my===tok&&r)ct.scrollTop=r*(ct.scrollHeight-ct.clientHeight);
  });
};

ct.addEventListener('scroll',function(){
  if(CK!=='webtoon')return;
  clearTimeout(wtT);
  var key=book.key,ch=cur;
  wtT=setTimeout(function(){
    var h=ct.scrollHeight-ct.clientHeight;
    if(book.key===key&&cur===ch&&h>0)lsSet('rd_wt_'+key,{ch:ch,r:ct.scrollTop/h});
  },300);
});

function turn(d){
  if(CK==='webtoon'){
    var room=d>0?ct.scrollHeight-ct.clientHeight-ct.scrollTop:ct.scrollTop;
    if(room>4){ct.scrollBy({top:d*ct.clientHeight*0.85,behavior:'smooth'});return}
  }
  if(d>0)next();else prev();
}

$('vp').addEventListener('click',function(e){
  if(!CK||!book||tedit)return;
  e.stopImmediatePropagation();
  e.preventDefault();
  if(swiped)return;
  if(S.fs&&ov){hideOv();return}
  var r=this.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
  if(CK==='rtl')x=1-x;
  if(x<0.3)turn(-1);
  else if(x>0.7)turn(1);
  else if(S.fs)showOv();
  else if(e.target.tagName==='IMG')zOpen(e.target.src);
},true);

$('app').addEventListener('touchend',function(e){
  if(CK!=='rtl'||!$('vp').contains(e.target))return;
  var t=e.changedTouches[0],dx=t.clientX-tx0,dy=t.clientY-ty0;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){
    e.stopPropagation();
    if(dx>0)next();else prev();
    swiped=true;
    setTimeout(function(){swiped=false},350);
  }
},{capture:true,passive:true});

/* ===== 3. 만화 만들기 ===== */
var PG=[],cover=null,busy=false,io=null,queue=Promise.resolve();

$('app').insertAdjacentHTML('beforeend',
'<div id="cmp" class="panel" hidden style="z-index:6">'+
'<div class="ph"><b>만화 만들기</b><span><button id="cmClr">비우기</button><button id="cmX">닫기</button></span></div>'+
'<div class="rows" id="cmr">'+
'<label>제목<input id="cmT" type="text" placeholder="만화 제목"></label>'+
'<label>작가<input id="cmA" type="text" placeholder="작가 이름"></label>'+
'<label>보기 방식<select id="cmM"><option value="ltr">페이지 (왼→오)</option><option value="rtl">일본식 (오→왼)</option><option value="webtoon">웹툰 (세로 스크롤)</option></select></label>'+
'<label>이미지 크기<select id="cmQ"><option value="0">원본</option><option value="1600" selected>너비 1600 (권장)</option><option value="1080">너비 1080 (용량 작게)</option></select></label>'+
'<div class="pad"><button id="cmAdd">+ 이미지 · ZIP</button><button id="cmOut">epub 만들기</button></div>'+
'<div class="pad"><button id="cmSort">이름순 정렬</button><button id="cmRev">순서 뒤집기</button></div>'+
'<div class="hint" id="cmS"></div>'+
'<div id="cmg" class="ggs" style="--gc:3"></div>'+
'</div></div>');
document.body.insertAdjacentHTML('beforeend','<input id="cmF" type="file" multiple accept="image/*,.zip,.cbz" class="hid">');
PN.splice(PN.length-1,0,'cmp');

function open(){render();$('cmp').hidden=false}
$('bkp').querySelector('.rows').insertAdjacentHTML('afterbegin','<div class="pad"><button id="bkCm">🖼 만화 만들기 (이미지 · ZIP)</button></div>');
$('bkCm').onclick=open;

function stat(m){$('cmS').textContent=(m?m+' · ':'')+PG.length+'쪽'+(PG.length?' · 그림을 누르면 이동, 화 나누기, 표지 지정':'')}

async function getBlob(p){
  if(p.blob)return p.blob;
  return new Blob([await readEntry(p.z,p.name)],{type:mime(p.name)});
}

function thumb(p,img){
  queue=queue.then(async function(){
    if(!p.url){
      var b=await getBlob(p),t=await mkTile(b,b.type);
      if(t)p.url=URL.createObjectURL(t);
    }
    if(p.url)img.src=p.url;
  }).catch(function(){});
}

function render(){
  var g=$('cmg'),top=$('cmr').scrollTop;
  if(io)io.disconnect();
  io=new IntersectionObserver(function(es){
    es.forEach(function(en){
      if(!en.isIntersecting)return;
      io.unobserve(en.target);
      thumb(en.target._p,en.target.firstChild);
    });
  },{root:$('cmr'),rootMargin:'300px 0px'});
  g.innerHTML='';
  PG.forEach(function(p,i){
    var d=document.createElement('div'),im=document.createElement('img'),n=document.createElement('span');
    d.className='gt';d._p=p;n.className='gn';
    n.textContent=(i+1)+(p===cover?' ★':'')+(p.ch?' · '+p.ch:'');
    d.appendChild(im);d.appendChild(n);
    d.onclick=function(){menu(p)};
    g.appendChild(d);
    io.observe(d);
  });
  $('cmr').scrollTop=top;
  stat();
}

function move(p,to){
  PG.splice(PG.indexOf(p),1);
  PG.splice(Math.max(0,Math.min(PG.length,to)),0,p);
  render();
}
function menu(p){
  var i=PG.indexOf(p);
  sheet((i+1)+'쪽',[
    {label:'크게 보기',fn:async function(){zOpen(URL.createObjectURL(await getBlob(p)),true)}},
    {label:'앞으로 한 칸',fn:function(){move(p,i-1)}},
    {label:'뒤로 한 칸',fn:function(){move(p,i+1)}},
    {label:'원하는 위치로 이동…',fn:function(){
      var n=parseInt(prompt('몇 쪽으로 옮길까요?',String(i+1)),10);
      if(n>=1)move(p,n-1);
    }},
    {label:'여기서 새 화 시작…',fn:function(){
      var t=prompt('화 제목 (비우면 화 구분 해제)',p.ch||(PG.slice(0,i).filter(function(x){return x.ch}).length+1)+'화');
      if(t!==null){p.ch=t.trim();render()}
    }},
    {label:'표지로 지정',fn:function(){cover=p;render()}},
    {label:'삭제',fn:function(){
      if(p.url)URL.revokeObjectURL(p.url);
      if(cover===p)cover=null;
      if(p.ch&&PG[i+1]&&!PG[i+1].ch)PG[i+1].ch=p.ch;
      PG.splice(i,1);
      render();
    }}
  ]);
}

$('cmAdd').onclick=function(){$('cmF').click()};
$('cmF').onchange=async function(e){
  var list=Array.prototype.slice.call(e.target.files),i,f,z,names,base;
  e.target.value='';
  if(busy)return;
  busy=true;
  list.sort(function(a,b){return nat(a.name,b.name)});
  for(i=0;i<list.length;i++){
    f=list[i];base=f.name.replace(/\.[^.]+$/,'').normalize('NFC');
    stat('읽는 중 '+(i+1)+' / '+list.length);
    try{
      if(/\.(zip|cbz)$/i.test(f.name)){
        z=await unzip(f);
        names=Object.keys(z.files).filter(function(n){
          return /\.(jpe?g|png|gif|webp|bmp|avif)$/i.test(n)&&!/__MACOSX|(^|\/)\._/.test(n);
        }).sort(nat);
        names.forEach(function(n,k){PG.push({z:z,name:n,ch:k?'':base})});
        if(!$('cmT').value)$('cmT').value=base;
      }else if(/^image\//.test(f.type)||/\.(jpe?g|png|gif|webp|bmp|avif|heic|heif)$/i.test(f.name)){
        PG.push({blob:f,name:f.name,ch:''});
      }
    }catch(er){alert(f.name+' 을(를) 읽지 못했어요. ('+emsg(er)+')')}
  }
  busy=false;
  render();
};

$('cmSort').onclick=function(){
  if(PG.some(function(p){return p.ch})&&!confirm('정렬하면 화 구분 위치가 달라질 수 있어요. 계속할까요?'))return;
  PG.sort(function(a,b){return nat(a.name,b.name)});render();
};
$('cmRev').onclick=function(){
  if(PG.some(function(p){return p.ch})&&!confirm('뒤집으면 화 구분 위치가 달라져요. 계속할까요?'))return;
  PG.reverse();render();
};
$('cmClr').onclick=function(){
  if(busy||!PG.length||!confirm('올린 이미지를 모두 비울까요?'))return;
  PG.forEach(function(p){if(p.url)URL.revokeObjectURL(p.url)});
  PG=[];cover=null;$('cmT').value='';$('cmA').value='';
  render();
};
$('cmX').onclick=function(){$('cmp').hidden=true};

/* 크기 조절 · 형식 변환 */
async function fit(src,maxW){
  var ok=/^image\/(jpeg|png|gif|webp)$/.test(src.type);
  if(ok&&(!maxW||src.type==='image/gif'))return src;
  var u=URL.createObjectURL(src),im=new Image();
  try{
    im.src=u;
    await im.decode();
    var w=im.naturalWidth,h=im.naturalHeight;
    if(ok&&w<=maxW)return src;
    var k=Math.min(1,maxW?maxW/w:1,Math.sqrt(16000000/(w*h)));
    var c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
    var x=c.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    x.drawImage(im,0,0,c.width,c.height);
    var out=await new Promise(function(r){c.toBlob(r,'image/jpeg',0.9)});
    c.width=0;c.height=0;
    if(!out)throw new Error('변환 실패');
    return out;
  }finally{URL.revokeObjectURL(u)}
}

/* zip (압축 없이 저장) */
var CRC=new Uint32Array(256);
for(var n=0;n<256;n++){for(var c=n,k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);CRC[n]=c}
function Zip(){this.parts=[];this.cd=[];this.off=0}
Zip.prototype.add=async function(name,data){
  var blob=data instanceof Blob?data:new Blob([data]),u=new Uint8Array(await blob.arrayBuffer()),crc=-1,i;
  for(i=0;i<u.length;i++)crc=CRC[(crc^u[i])&255]^(crc>>>8);
  crc=(crc^-1)>>>0;
  var nb=new TextEncoder().encode(name),h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,33,true);
  h.setUint32(14,crc,true);h.setUint32(18,u.length,true);h.setUint32(22,u.length,true);h.setUint16(26,nb.length,true);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);
  d.setUint32(16,crc,true);d.setUint32(20,u.length,true);d.setUint32(24,u.length,true);d.setUint16(28,nb.length,true);d.setUint32(42,this.off,true);
  this.parts.push(h.buffer,nb,blob);
  this.cd.push(d.buffer,nb);
  this.off+=30+nb.length+u.length;
};
Zip.prototype.finish=function(){
  var size=this.cd.reduce(function(s,x){return s+x.byteLength},0),e=new DataView(new ArrayBuffer(22)),count=this.cd.length/2;
  e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);
  e.setUint32(12,size,true);e.setUint32(16,this.off,true);
  return new Blob(this.parts.concat(this.cd,[e.buffer]),{type:'application/epub+zip'});
};

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
var XH='<?xml version="1.0" encoding="utf-8"?>\n';
function page(body){return XH+'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>comic</title></head><body>'+body+'</body></html>'}

async function build(title,author,mode){
  var zip=new Zip(),items=[],spine=[],nav=[],group=[],doc=0,i,p,b,ext,img;
  var maxW=Number($('cmQ').value),cv=cover||PG[0];
  var marked=PG.filter(function(x,k){return x.ch||k===0}).length;
  var useCh=PG.some(function(x){return x.ch})&&marked>=2;
  await zip.add('mimetype','application/epub+zip');
  await zip.add('META-INF/container.xml',XH+'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  await zip.add('META-INF/reader-comic-'+mode,'1');
  async function flush(){
    if(!group.length)return;
    doc++;
    var fn='p'+doc+'.xhtml';
    await zip.add('OEBPS/'+fn,page(group.join('')));
    items.push('<item id="p'+doc+'" href="'+fn+'" media-type="application/xhtml+xml"/>');
    spine.push('<itemref idref="p'+doc+'"/>');
    group=[];
  }
  for(i=0;i<PG.length;i++){
    p=PG[i];
    stat('담는 중 '+(i+1)+' / '+PG.length);
    b=await fit(await getBlob(p),maxW);
    ext={'image/png':'png','image/gif':'gif','image/webp':'webp'}[b.type]||'jpg';
    img='i'+(i+1)+'.'+ext;
    await zip.add('OEBPS/'+img,b);
    items.push('<item id="i'+(i+1)+'" href="'+img+'" media-type="image/'+(ext==='jpg'?'jpeg':ext)+'"'+(p===cv?' properties="cover-image"':'')+'/>');
    if(p.ch||group.length>=(mode==='webtoon'?30:1))await flush();
    var title1=useCh?(p.ch||(i===0?'앞부분':'')):(mode==='webtoon'?'':(i+1)+'쪽');
    if(title1)nav.push('<li><a href="p'+(doc+1)+'.xhtml">'+esc(title1)+'</a></li>');
    group.push('<p><img src="'+img+'" alt=""/></p>');
  }
  await flush();
  await zip.add('OEBPS/nav.xhtml',page('<nav epub:type="toc"><ol>'+nav.join('')+'</ol></nav>'));
  await zip.add('OEBPS/content.opf',XH+'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">comic-'+Date.now()+'</dc:identifier><dc:title>'+esc(title)+'</dc:title>'+(author?'<dc:creator>'+esc(author)+'</dc:creator>':'')+'<dc:language>ko</dc:language><meta property="dcterms:modified">'+new Date().toISOString().slice(0,19)+'Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'+items.join('')+'</manifest><spine'+(mode==='rtl'?' page-progression-direction="rtl"':'')+'>'+spine.join('')+'</spine></package>');
  return zip.finish();
}

async function share(file){
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}
  }catch(e){if(e.name==='AbortError')return}
  var a=document.createElement('a');
  a.href=URL.createObjectURL(file);a.download=file.name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},3000);
}

$('cmOut').onclick=async function(){
  if(busy)return;
  if(!PG.length){alert('이미지를 먼저 추가해 주세요.');return}
  busy=true;this.disabled=true;
  try{
    var title=$('cmT').value.trim()||'제목 없는 만화';
    var blob=await build(title,$('cmA').value.trim(),$('cmM').value);
    var file=new File([blob],title.replace(/[\\/:*?"<>|]+/g,' ').slice(0,80)+'.epub',{type:'application/epub+zip'});
    stat('완성 '+(blob.size/1048576).toFixed(1)+'MB');
    sheet('어떻게 저장할까요?',[
      {label:'서재에 저장',fn:async function(){
        await importFiles([file]);
        alert(L.files.some(function(f){return f.name===file.name&&f.size===file.size})?'서재에 저장했어요.':'저장하지 못했어요. 파일로 내보내 주세요.');
      }},
      {label:'파일로 내보내기',fn:function(){share(file)}}
    ]);
  }catch(e){alert('만들지 못했어요. ('+emsg(e)+')');stat()}
  busy=false;this.disabled=false;
};

document.querySelector('.hsub').textContent+=' · v12';
})();
