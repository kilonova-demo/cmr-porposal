const s=[...document.querySelectorAll('#lienzo>section')],l=document.getElementById('lienzo');let n=0;
const ir=(k,guardar=true)=>{n=Math.max(0,Math.min(s.length-1,k));s.forEach((x,i)=>{x.classList.toggle('activa',i===n);x.setAttribute('aria-hidden',i!==n)});if(guardar)history.replaceState(null,'','#'+(n+1))};
const ajustar=()=>{const e=Math.min(document.documentElement.clientWidth/1920,document.documentElement.clientHeight/1080);l.style.transform='scale('+e+') translate(-50%,-50%)'};
const leer=()=>ir((parseInt(location.hash.slice(1),10)||1)-1,false);
addEventListener('resize',ajustar);addEventListener('hashchange',leer);
addEventListener('keydown',e=>{if(e.target.closest('button')&&(e.key===' '||e.key==='Enter'))return;if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();ir(n+1)}else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();ir(n-1)}else if(e.key==='Home')ir(0);else if(e.key==='End')ir(s.length-1);else if(e.key==='f')document.documentElement.requestFullscreen()});
let x0=0;addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});addEventListener('touchend',e=>{const v=e.changedTouches[0].clientX-x0;if(Math.abs(v)>50)ir(n+(v<0?1:-1))});
document.getElementById('antes').onclick=()=>ir(n-1);document.getElementById('sigue').onclick=()=>ir(n+1);ajustar();leer();
