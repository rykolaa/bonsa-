// Fabrique la version de test (dossier test/) à partir de index.html : node construire-test.js <dossier de sortie>
// Mémoire séparée (préfixe), aucun service worker, sélecteur Base / Pro visible.
const fs=require('fs'), path=require('path');
const out=process.argv[2]; if(!out) throw Error('dossier de sortie manquant');
let h=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const R=(a,b)=>{ if(h.split(a).length!==2) throw Error('introuvable ou multiple : '+a.slice(0,60)); h=h.replace(a,()=>b); };
const memoire=`<meta name="robots" content="noindex">
<script>
/* VERSION DE TEST : mémoire séparée. La vraie collection de ce navigateur n'est ni lue ni modifiée. */
(function(){
  var P='yb_test_vierge_', S=Storage.prototype;
  ['getItem','setItem','removeItem'].forEach(function(f){ var o=S[f]; S[f]=function(k){ var a=[].slice.call(arguments); if(this===window.localStorage) a[0]=P+k; return o.apply(this,a); }; });
  ['open','deleteDatabase'].forEach(function(f){ var o=IDBFactory.prototype[f]; IDBFactory.prototype[f]=function(n){ var a=[].slice.call(arguments); a[0]=P+n; return o.apply(this,a); }; });
  try{ localStorage.setItem('yb_offre_essai','1'); }catch(e){}
})();
</script>
`;
const i=h.indexOf('<script>'); h=h.slice(0,i)+memoire+h.slice(i);
R('<title>Yūgen Bonsaï</title>','<title>TEST — Yūgen Bonsaï</title>');
R('name="apple-mobile-web-app-title" content="Yūgen Bonsaï"','name="apple-mobile-web-app-title" content="Yūgen Test"');
R('rel="apple-touch-icon" href="icon-192.png"','rel="apple-touch-icon" href="../icon-192.png"');
R("if('serviceWorker' in navigator){\n  window.addEventListener('load'","if(false){   // version de test : pas de service worker\n  window.addEventListener('load'");
R("async function forcerMiseAJourApp(){","async function forcerMiseAJourApp(){\n  location.href = location.pathname + '?forcemaj=' + Date.now(); return;   // version de test : ne pas toucher au cache de la vraie app");
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'index.html'),h);
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({name:'Yūgen Bonsaï — Test',short_name:'Yūgen Test',start_url:'./',scope:'./',display:'standalone',background_color:'#f7f4ee',theme_color:'#1a1a18',lang:'fr',icons:[192,512].map(n=>({src:`../icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose:'any'}))},null,2)+'\n');
