import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [modulePath, version] = process.argv.slice(2)
const { listing, checkPackage, chromeCopy } = await import(
  pathToFileURL(modulePath)
)
const data = listing('store', version)
checkPackage(data, 'dist/chrome')
const output = 'dist'
const save = (name, value) => writeFileSync(join(output, name), value)
const escapeHtml = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const png = (bytes) => `data:image/png;base64,${bytes.toString('base64')}`
const logo = png(readFileSync('public/icons/128.png'))
const both = ['en-US', 'es-ES']
  .map(
    (lang) =>
      (lang === 'es-ES' ? 'ESPAÑOL' : 'ENGLISH') +
      '\n\n' +
      data.locales[lang].description,
  )
  .join('\n\n')
save('EN-ES.txt', both)

function field(label, text, lang = 'es') {
  return `<article><header><strong>${escapeHtml(label)}</strong><button hidden type="button" aria-label="Copiar ${escapeHtml(label)}">Copiar</button></header>
<textarea lang="${lang}" readonly rows="3" aria-label="${escapeHtml(label)}" spellcheck="false">${escapeHtml(text)}</textarea></article>`
}

function section(lang, title) {
  const copy = data.locales[lang]
  save(`${copy.folder}.txt`, copy.description)
  const shots = data.images
    .filter((image) => image.locale === lang)
    .map((image) => {
      const file = `${copy.folder}-${data.screens[image.index]}.png`
      return `<a download="${file}" href="${png(image.bytes)}"><img alt="${escapeHtml(copy.captions[image.index])}" width="1280" height="800">
      <span>↓ Descargar ${file}</span></a>`
    })
    .join('')
  return `<section id="${copy.folder}"><h2>${title}</h2>
  ${field('Descripción', copy.description, lang)}
  <div class="grid">${shots}</div><h3>Privacidad</h3>
  ${field('Propósito único', copy.summary, lang)}
  ${Object.entries(copy.permissions)
    .map(([name, value]) => field(name, value, lang))
    .join('')}</section>`
}

save(
  'Ficha.html',
  `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(data.name)} · Chrome ${version}</title>
<style>
*{box-sizing:border-box}body{max-width:820px;margin:auto;padding:28px clamp(16px,5vw,40px) 72px;background:#f8faff;color:#18203a;font:16px/1.5 system-ui}
header,nav{display:flex;align-items:center;gap:12px}article header{justify-content:space-between;margin-bottom:6px}
h1{font-size:clamp(22px,4vw,30px);letter-spacing:-.04em;margin:0}small{color:#535f83}
nav{position:sticky;top:0;padding:14px 0;background:#f8faff;flex-wrap:wrap;border-bottom:1px solid #d6dcef;font-size:14px;z-index:1}
a{color:#354bb4;font-weight:600;text-underline-offset:3px}nav a:last-child{margin-left:auto}
section{scroll-margin:100px}h2{font-size:23px;margin:26px 0 0;letter-spacing:-.03em}
article{padding:12px 0;border-bottom:1px solid #dde2f2}button{background:#e8ebfd;color:#273890;font:600 14px system-ui;border:none;border-radius:8px;padding:9px 14px;cursor:pointer;min-width:100px}
button:hover,button:focus-visible,.grid span{background:#354bb4;color:white}button[data-ok]{background:#126754;color:white}
textarea{display:block;width:100%;field-sizing:content;min-height:1.55em;resize:vertical;font:inherit;color:#353e57;background:transparent;border:0;padding:0;overflow-wrap:anywhere}
textarea:focus-visible{outline:2px solid #475ccc;outline-offset:3px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0;font-size:14px}
.grid img{display:block;width:100%;height:auto;border-radius:10px;margin-bottom:7px}.grid a{text-decoration:none}.grid span{display:block;text-align:center;border-radius:8px;padding:8px}
@media(max-width:520px){.grid{grid-template-columns:1fr}nav a:last-child{margin:0}}
</style>
<header><img src="${logo}" width="48" height="48" alt=""><div><h1>${escapeHtml(data.name)}</h1><small>Chrome Web Store · ${version}</small></div></header>
<nav><a href="#es">Español</a><a href="#en">English</a><a href="#both">EN + ES</a><a href="#links">Enlaces</a><a href="https://chrome.google.com/webstore/devconsole/" target="_blank" rel="noopener noreferrer">Abrir panel ↗</a></nav>
<main><noscript>Para copiar un campo, pulsa dentro y usa Ctrl+A y Ctrl+C.</noscript>
<p>Selecciona el idioma en la parte superior de la ficha. Usa la descripción y las capturas localizadas de ese idioma.</p>
${section('es-ES', 'Español')}${section('en-US', 'English')}
<section id="both"><h2>Texto bilingüe</h2>
${field('English + Español', both)}
</section>
<section id="links"><h2>Campos adicionales</h2>
<p>Deja «URL oficial» en blanco si no tienes un sitio verificado en Google Search Console.</p>
${field('URL de la página principal', data.homepage)}${field('URL de asistencia', data.support)}${field('Política de privacidad', data.privacy)}</section></main>
<script>
for(const img of document.querySelectorAll('a[download] img')) img.src=img.parentElement.href
for(const button of document.querySelectorAll('button')){
  const box=button.closest('article').querySelector('textarea')
  const label=button.getAttribute('aria-label')
  button.hidden=false
  button.setAttribute('aria-live','polite')
  let timer
  function select(){
    box.focus({preventScroll:true})
    box.select()
  }
  button.onclick=async()=>{
    clearTimeout(timer)
    let ok=false
    try {
      await navigator.clipboard.writeText(box.value)
      ok=true
    } catch {
      select()
      try { ok=document.execCommand('copy') } catch {}
      if(ok) button.focus({preventScroll:true})
      else select()
    }
    button.toggleAttribute('data-ok',ok)
    button.textContent=ok?'✓ Copiado':(navigator.platform.startsWith('Mac')?'Pulsa ⌘C':'Pulsa Ctrl+C')
    button.setAttribute('aria-label',button.textContent)
    timer=setTimeout(()=>{
      button.textContent='Copiar'
      button.setAttribute('aria-label',label)
      button.removeAttribute('data-ok')
    },3000)
  }
}
</script></html>`,
)
console.log(chromeCopy(data))
console.log(
  'Chrome · dist/Ficha.html · dist/EN-ES.txt · dist/en.txt · dist/es.txt',
)
