import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { formats, promoImage } from './store-promo.mjs'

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

const languages = ['es-ES', 'en-US']
const locales = languages.map((lang) => data.locales[lang])
for (const copy of locales) save(`${copy.folder}.txt`, copy.description)

function imageLink(file, bytes, caption, width, height) {
  return `<a download="${file}" href="${png(bytes)}"><img alt="${escapeHtml(caption)}" width="${width}" height="${height}">
      <span>↓ ${escapeHtml(caption)} · ${width} × ${height}</span></a>`
}
const shots = data.images
  .map((image) => {
    const copy = data.locales[image.locale]
    const file = `${copy.folder}-${data.screens[image.index]}.png`
    return `<div data-shot="${copy.folder}">${imageLink(file, image.bytes, copy.captions[image.index], 1280, 800)}</div>`
  })
  .join('')
const promos = (
  await Promise.all(
    formats.map(async (format) => {
      const { name, label, width, height } = format
      return imageLink(
        `Fuzzy-${name}-${width}x${height}.png`,
        await promoImage(format),
        label,
        width,
        height,
      )
    }),
  )
).join('')

function privacy(lang) {
  const copy = data.locales[lang]
  return `<div data-privacy="${copy.folder}"><h3>Una sola finalidad</h3>
  ${field('Descripción de la finalidad única', copy.summary, lang)}
  <h3>Justificación de permiso</h3>
  ${['tabs', 'storage', 'bookmarks', 'history', 'sessions']
    .map((name) =>
      field(`Justificación de ${name}`, copy.permissions[name], lang),
    )
    .join('')}</div>`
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
section,h3{scroll-margin-top:64px}
section>header{justify-content:space-between;flex-wrap:wrap;margin-top:26px}
section>header h2{margin:0}select{font:inherit;color:#273890;background:white;border:1px solid #b0bde7;border-radius:8px;padding:7px}
h3{margin:20px 0 0;font-size:17px;color:#354bb4}p{margin:6px 0 12px;color:#47536d;font-size:15px}
#promo{align-items:end;grid-template-columns: 11fr 17.5fr}#promo span{font-size:13px}
h2{font-size:23px;margin:26px 0 0;letter-spacing:-.03em}
article{padding:12px 0;border-bottom:1px solid #dde2f2}button{background:#e8ebfd;color:#273890;font:600 14px system-ui;border:none;border-radius:8px;padding:9px 14px;cursor:pointer;min-width:100px}
button:hover,button:focus-visible,.grid span{background:#354bb4;color:white}button[data-ok]{background:#126754;color:white}
textarea{display:block;width:100%;field-sizing:content;min-height:1.55em;resize:vertical;font:inherit;color:#353e57;background:transparent;border:0;padding:0;overflow-wrap:anywhere}
textarea:focus-visible{outline:2px solid #475ccc;outline-offset:3px}
.shot-links:not([hidden]){display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;margin:10px 0 26px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0;font-size:14px}
.grid img{display:block;width:100%;height:auto;border-radius:10px;margin-bottom:7px}.grid a{text-decoration:none}.grid span{display:block;text-align:center;border-radius:8px;padding:8px}
@media(max-width:760px){section,h3{scroll-margin-top:106px}}
@media(max-width:520px){.grid,#promo{grid-template-columns:1fr}nav a:last-child{margin:0}}
</style>
<header><img src="${logo}" width="48" height="48" alt=""><div><h1>${escapeHtml(data.name)}</h1><small>Chrome Web Store · ${version}</small></div></header>
<nav><a href="#listing">Ficha de Play Store</a><a href="#global">Recursos globales</a><a href="#links">Campos adicionales</a><a href="#privacy">Privacidad</a><a href="https://chrome.google.com/webstore/devconsole/" target="_blank" rel="noopener noreferrer">Abrir panel ↗</a></nav>
<main><noscript>Para copiar un campo, pulsa dentro y usa Ctrl+A y Ctrl+C.</noscript>
<section id="listing"><header><h2>Ficha de Play Store</h2>
<select id="locale" aria-label="Idioma de la descripción y las capturas"><option value="es">Español</option><option value="en">English</option><option value="both">Para todos los idiomas</option></select></header>
${locales.map((copy, i) => `<div data-description="${copy.folder}">${field('Descripción', copy.description, languages[i])}</div>`).join('')}
<div data-description="both">${field('Descripción', both)}</div>
<div id="localized"><h3>Capturas de pantalla localizadas</h3>
<div id="screens" class="grid">${shots}</div></div></section>
<section id="global"><h2>Recursos globales</h2>
<h3>Capturas de pantalla globales</h3>
<div id="global-shots"></div>
<div id="promo" class="grid">${promos}</div></section>
<section id="links"><h2>Campos adicionales</h2>
<h3>URL oficial</h3>
<p>Déjala en blanco si no tienes un sitio verificado en Google Search Console. El enlace a GitHub va en el campo siguiente.</p>
${field('URL de la página principal', data.homepage)}${field('URL de asistencia', data.support)}</section>
<section id="privacy"><header><h2>Privacidad</h2>
<select id="privacy-language" aria-label="Idioma de las justificaciones"><option value="es">Español</option><option value="en">English</option></select></header>
${languages.map(privacy).join('')}
<h3>Política de privacidad</h3>${field('URL de la política de privacidad', data.privacy)}</section></main>
<script>
const allShots=document.createElement('div')
allShots.className='shot-links'
for(const image of document.querySelectorAll('#screens a')){
  const link=image.cloneNode(false)
  link.textContent='↓ '+link.download
  allShots.append(link)
}
document.querySelector('#global-shots').append(allShots)
const locale=document.querySelector('#locale')
const privacyLanguage=document.querySelector('#privacy-language')
function showLanguage(group,language){
  for(const item of document.querySelectorAll('[data-'+group+']')){
    item.hidden=language!=='all' && item.dataset[group]!==language
  }
}
function updateListing(){
  const both=locale.value==='both'
  showLanguage('description',locale.value)
  showLanguage('shot',both?'all':locale.value)
  const localized=document.querySelector('#localized')
  localized.hidden=both
  allShots.hidden=both
  document.querySelector(both?'#global-shots':'#localized').append(document.querySelector('#screens'))
}
locale.onchange=updateListing
privacyLanguage.onchange=()=>showLanguage('privacy',privacyLanguage.value)
updateListing()
privacyLanguage.onchange()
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
