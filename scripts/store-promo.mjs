import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const formats = [
  {
    name: 'tile',
    label: 'Imagen en mosaico promocional pequeña',
    width: 440,
    height: 280,
  },
  {
    name: 'marquee',
    label: 'Recuadro de promoción de marquesina (opcional)',
    width: 1400,
    height: 560,
  },
]

export async function promoImage({ name, width, height }, bytes) {
  const path = join('store', 'promo', `${name}.png`)
  const png = bytes ?? (await readFile(path))
  if (
    png.length > 2 * 1024 ** 2 ||
    png.length < 33 ||
    png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
    png.readUInt32BE(16) !== width ||
    png.readUInt32BE(20) !== height ||
    png[24] !== 8 ||
    png[25] !== 2
  )
    throw new Error(
      `Expected a 24-bit RGB PNG at ${path} (${width} × ${height})`,
    )
  if (bytes) await writeFile(path, png)
  return png
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const {
    GITHUB_STEP_SUMMARY,
    GITHUB_SERVER_URL,
    GITHUB_REPOSITORY,
    GITHUB_SHA,
  } = process.env
  for (const format of formats) {
    await promoImage(format)
    const { name, label, width, height } = format
    const path = `store/promo/${name}.png`
    console.log(`Verified ${path} (${width} × ${height})`)
    if (GITHUB_STEP_SUMMARY) {
      await appendFile(
        GITHUB_STEP_SUMMARY,
        `- [${label} · ${width} × ${height}](${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/blob/${GITHUB_SHA}/${path})\n`,
      )
    }
  }
}

// The marquee uses the live popup from the screenshot fixture.
export async function capturePromos(page) {
  await mkdir('store/promo', { recursive: true })
  await page.evaluate(async () => {
    const app = document.querySelector('#app')
    const popup = app.querySelector('main')
    const art = document.createElement('div')
    art.id = 'art'
    art.innerHTML = `
      <svg viewBox="0 0 1400 560" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wave"><stop stop-color="#36ffff"/><stop offset=".37" stop-color="#67abff"/><stop offset=".72" stop-color="#a48eff"/><stop offset="1" stop-color="#ff97fa"/></linearGradient>
        </defs>
        ${Array.from({ length: 34 }, (_, i) => `<path d="M-50 ${290 + i * 11} C330 ${-280 + i * 14} 735 ${960 - i * 12} 1450 ${-145 + i * 9}" stroke="url(#wave)" fill="none" stroke-width="${i === 0 ? 3 : 1.6}" opacity="${0.82 - i * 0.022}"/>`).join('')}
      </svg>
      <div id="brand"><div class="plate"><img alt="" src="${chrome.runtime.getURL('icons/128.png')}"></div>
        <div class="keys"><span>Alt</span><span>K</span></div>
        <i></i><i></i><i></i>
      </div>`
    app.replaceChildren(art, popup)
    await art.querySelector('img').decode()
    await document.fonts.ready
  })
  await page.addStyleTag({
    content: `
    html{font-size:21px}
    body,#app{width:100vw;height:100vh;overflow:hidden;margin:0}
    #app{position:relative;display:grid;align-items:center;justify-items:end;padding:0 6vw 0 0;box-sizing:border-box;
      background:radial-gradient(ellipse at 2% 94%,#00cffe,transparent 46%),
        radial-gradient(ellipse at 95% 0%,#ce44fe,transparent 52%),
        linear-gradient(128deg,#102582,#3f37e7 44%,#5024c6 68%,#180b65)}
    #art,#art svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    #art{background:radial-gradient(#fff3 1px, transparent 1.6px) 0 0 / 24px 24px;mask-image:none}
    #brand{position:absolute;width:480px;height:480px;top:50%;left:21%;transform:translate(-50%,-50%)}
    .plate{position:absolute;left:77px;top:50px;width:300px;height:300px;display:grid;place-items:center;
      transform:rotate(-11deg);border-radius:26%;background:linear-gradient(140deg,#fff 20%,#f2f7ff 60%,#d1cfff);
      box-shadow:inset 0 0 0 4px #ffffffaa,0 6px 0 #cdd7ff,0 13px 0 #93a6ff,0 19px 0 #6774d7,0 32px 32px #11064b80,0 54px 84px #0e137984}
    .plate img{width:72%;filter:drop-shadow(0 10px 12px #3b2dbc33)}
    .keys{position:absolute;display:flex;gap:15px;left:184px;top:302px;transform:rotate(8deg)}
    .keys span{display:grid;place-items:center;height:98px;min-width:102px;padding:0 28px;
      border-radius:25px;border:3px solid #e8f4ff77;color:white;
      font:600 52px/1 system-ui;letter-spacing:-.04em;
      background:linear-gradient(145deg,#42447d,#19193f);
      box-shadow:inset 1px 3px 4px #ffffff24,0 5px 0 #181d52,0 14px 0 #090e34,0 22px 18px #12094b75}
    #brand i{position:absolute;top:33px;left:394px;width:47px;height:47px;background:#fff;
      clip-path:polygon(50% 0,61% 36%,100% 50%,61% 62%,50% 100%,38% 62%,0 50%,38% 36%)}
    #brand i:nth-last-child(2){top:90px;left:430px;width:22px;height:22px}
    #brand i:last-child{top:376px;left:52px;width:32px;height:32px}
    #app main{position:relative;--popup-width:740px;--popup-height:480px;width:740px;max-height:480px;
      transform:rotate(-3deg);border-radius:26px;overflow:hidden;background:#fcfdff;
      box-shadow:0 0 0 3px #ffffff88,0 16px 0 #a8adff66,0 28px 0 #c5cbff44,0 36px 80px #150556aa}
    @media(max-width:500px){
      #brand{left:50%;transform:translate(-50%,-50%) scale(.58)}
      #app main{display:none}
      #art{background-size:15px 15px}
    }`,
  })
  for (const format of formats) {
    const { width, height } = format
    await page.setViewportSize({ width, height })
    await promoImage(format, await page.screenshot({ animations: 'disabled' }))
  }
}
