const $ = id => document.getElementById(id);
const canvas=$('canvas'), ctx=canvas.getContext('2d'), stage=$('stage'), textLayer=$('textLayer');
let img=null, imgX=0, imgY=0, zoom=1, baseScale=1, imageReady=false, cropped=false;
let cropW=1080,cropH=1080,texts=[],selectedId=null,nextId=1,drag=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function setDimensions(w,h){
  cropW=clamp(Math.round(Number(w)||1),1,10000); cropH=clamp(Math.round(Number(h)||1),1,10000);
  $('widthInput').value=cropW; $('heightInput').value=cropH;
  canvas.width=cropW; canvas.height=cropH;
  stage.style.aspectRatio=`${cropW}/${cropH}`;
  $('sizeReadout').textContent=`${cropW} × ${cropH} px`;
  fitStage(); draw(); renderTexts();
}
function fitStage(){
  const wrap=document.querySelector('.stage-wrap');
  if(!wrap)return;
  const maxW=Math.max(20,wrap.clientWidth-24),maxH=Math.max(20,wrap.clientHeight-24);
  const ratio=cropW/cropH;
  let w=maxW,h=w/ratio;if(h>maxH){h=maxH;w=h*ratio;}
  stage.style.width=`${w}px`;stage.style.height=`${h}px`;
}
function fitImage(){
  if(!img)return;
  baseScale=Math.max(cropW/img.width,cropH/img.height);
  zoom=1;$('zoom').value=100;$('zoomValue').textContent='100%';
  const s=baseScale;imgX=(cropW-img.width*s)/2;imgY=(cropH-img.height*s)/2;
  draw();
}
function draw(){
  ctx.clearRect(0,0,cropW,cropH);
  ctx.fillStyle='#182235';ctx.fillRect(0,0,cropW,cropH);
  if(img){const s=baseScale*zoom;ctx.drawImage(img,imgX,imgY,img.width*s,img.height*s);stage.classList.add('has-image');$('emptyState').style.display='none';}
  else {stage.classList.remove('has-image');$('emptyState').style.display='flex';}
}
function pointerPos(e){const r=stage.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*cropW,y:(e.clientY-r.top)/r.height*cropH};}
function imagePointerDown(e){
  if(!img||cropped)return;
  drag={type:'image',start:pointerPos(e),x:imgX,y:imgY};stage.setPointerCapture(e.pointerId);
}
stage.addEventListener('pointerdown',e=>{
  const target=e.target.closest('.text-item');
  if(target){const id=Number(target.dataset.id);selectText(id);const p=pointerPos(e),t=texts.find(x=>x.id===id);drag={type:'text',id,dx:p.x-t.x,dy:p.y-t.y};target.setPointerCapture?.(e.pointerId);e.preventDefault();return;}
  imagePointerDown(e);
});
stage.addEventListener('pointermove',e=>{
  if(!drag)return;const p=pointerPos(e);
  if(drag.type==='image'){imgX=drag.x+(p.x-drag.start.x);imgY=drag.y+(p.y-drag.start.y);draw();}
  else {const t=texts.find(x=>x.id===drag.id);if(t){t.x=p.x-drag.dx;t.y=p.y-drag.dy;renderTexts();}}
});
stage.addEventListener('pointerup',()=>drag=null);stage.addEventListener('pointercancel',()=>drag=null);

$('fileInput').addEventListener('change',e=>{
 const file=e.target.files[0];if(!file)return;
 if(!file.type.startsWith('image/')){alert('कृपया image file चुनें।');return;}
 const url=URL.createObjectURL(file),newImg=new Image();
 newImg.onload=()=>{img=newImg;cropped=false;texts=[];selectedId=null;fitImage();renderTexts();$('cropBtn').disabled=false;$('addTextBtn').disabled=false;$('downloadBtn').disabled=false;$('status').textContent=`${img.width} × ${img.height} px फोटो लोड हुई`;URL.revokeObjectURL(url);};
 newImg.onerror=()=>{alert('फोटो लोड नहीं हो सकी।');URL.revokeObjectURL(url);};newImg.src=url;
});
$('preset').addEventListener('change',()=>{
 const v=$('preset').value;if(v==='custom')return;
 const [w,h]=v.split(':').map(Number);setDimensions(w*360,h*360);
});
$('applySizeBtn').addEventListener('click',()=>{setDimensions($('widthInput').value,$('heightInput').value);if(img)fitImage();});
$('zoom').addEventListener('input',e=>{
 if(!img)return;const next=Number(e.target.value)/100,old=zoom,centerX=cropW/2,centerY=cropH/2;
 const factor=next/old;imgX=centerX-(centerX-imgX)*factor;imgY=centerY-(centerY-imgY)*factor;zoom=next;$('zoomValue').textContent=e.target.value+'%';draw();
});
$('centerBtn').addEventListener('click',()=>{if(img)fitImage();});
$('cropBtn').addEventListener('click',()=>{if(!img)return;cropped=true;$('status').textContent='Crop apply हो गया — अब टेक्स्ट जोड़ें';$('cropBtn').textContent='Crop applied ✓';$('cropBtn').disabled=true;});
$('addTextBtn').addEventListener('click',()=>{
 if(!img)return;const t={id:nextId++,text:'अपना टेक्स्ट लिखें',x:cropW/2,y:cropH/2,size:Math.max(24,Math.round(cropW*.045)),color:'#ffffff',font:'Arial',weight:'700'};
 texts.push(t);selectText(t.id);renderTexts();
});
function selectText(id){
 selectedId=id;const t=texts.find(x=>x.id===id);const editor=$('textEditor');
 editor.classList.toggle('disabled',!t);
 ['textContent','fontSize','textColor','fontFamily','fontWeight','deleteTextBtn'].forEach(id=>$(id).disabled=!t);
 if(t){$('textContent').value=t.text;$('fontSize').value=t.size;$('textColor').value=t.color;$('fontFamily').value=t.font;$('fontWeight').value=t.weight;}
 renderTexts();
}
function renderTexts(){
 textLayer.innerHTML='';const sx=stage.clientWidth/cropW,sy=stage.clientHeight/cropH;
 texts.forEach(t=>{
  const el=document.createElement('div');el.className='text-item'+(t.id===selectedId?' selected':'');el.dataset.id=t.id;el.textContent=t.text;
  el.style.left=(t.x*sx)+'px';el.style.top=(t.y*sy)+'px';el.style.fontSize=(t.size*sx)+'px';el.style.color=t.color;el.style.fontFamily=t.font;el.style.fontWeight=t.weight;
  textLayer.appendChild(el);
 });
 const list=$('textList');list.innerHTML='';
 if(!texts.length){list.innerHTML='<p class="hint">अभी कोई टेक्स्ट नहीं है।</p>';return;}
 texts.forEach(t=>{const row=document.createElement('div');row.className='text-row'+(t.id===selectedId?' active':'');
  const span=document.createElement('span');span.textContent=t.text||'(खाली टेक्स्ट)';const del=document.createElement('button');del.textContent='×';del.title='Delete';
  row.append(span,del);row.addEventListener('click',()=>selectText(t.id));del.addEventListener('click',e=>{e.stopPropagation();texts=texts.filter(x=>x.id!==t.id);if(selectedId===t.id)selectText(null);else renderTexts();});list.appendChild(row);
 });
}
$('textContent').addEventListener('input',e=>{const t=texts.find(x=>x.id===selectedId);if(t){t.text=e.target.value;renderTexts();}});
$('fontSize').addEventListener('input',e=>{const t=texts.find(x=>x.id===selectedId);if(t){t.size=clamp(Number(e.target.value)||8,8,300);renderTexts();}});
$('textColor').addEventListener('input',e=>{const t=texts.find(x=>x.id===selectedId);if(t){t.color=e.target.value;renderTexts();}});
$('fontFamily').addEventListener('change',e=>{const t=texts.find(x=>x.id===selectedId);if(t){t.font=e.target.value;renderTexts();}});
$('fontWeight').addEventListener('change',e=>{const t=texts.find(x=>x.id===selectedId);if(t){t.weight=e.target.value;renderTexts();}});
$('deleteTextBtn').addEventListener('click',()=>{texts=texts.filter(x=>x.id!==selectedId);selectText(null);});
$('downloadBtn').addEventListener('click',()=>{
 if(!img)return;
 const out=document.createElement('canvas');out.width=cropW;out.height=cropH;const c=out.getContext('2d');
 c.drawImage(canvas,0,0);
 texts.forEach(t=>{c.save();c.font=`${t.weight} ${t.size}px "${t.font}"`;c.fillStyle=t.color;c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=Math.max(1,t.size*.06);
  const maxWidth=cropW*.94,words=t.text.split('\n'),lines=[];
  words.forEach(par=>{let line='';par.split(' ').forEach(word=>{const test=line?line+' '+word:word;if(c.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;});lines.push(line);});
  const lineH=t.size*1.18,startY=t.y-(lines.length-1)*lineH/2;lines.forEach((line,i)=>c.fillText(line,t.x,startY+i*lineH,maxWidth));c.restore();});
 const a=document.createElement('a');a.download=`crop-${cropW}x${cropH}.png`;a.href=out.toDataURL('image/png');a.click();
});
$('resetBtn').addEventListener('click',()=>{
 img=null;cropped=false;texts=[];selectedId=null;nextId=1;$('fileInput').value='';$('cropBtn').disabled=true;$('cropBtn').textContent='Crop apply करें';$('addTextBtn').disabled=true;$('downloadBtn').disabled=true;$('status').textContent='कोई फोटो अपलोड नहीं है';fitImage();draw();selectText(null);
});
window.addEventListener('resize',()=>{fitStage();renderTexts();});
setDimensions(1080,1080);selectText(null);
