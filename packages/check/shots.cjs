// Takes every picture in docs/screenshots from the real site, and the still ones shown when there is no 3D (assets/plain). npm run shots
const fs = require('fs'), path = require('path'), { serve, chrome } = require('./serve.cjs'), OUT = path.join(__dirname, '../../docs/screenshots')
// name, place, how long you have stood there, how far along the walk to the next, how far into the opening
const STOPS = [['01-opening', 0, 0, 0, .6], ['02-delhi', 0, .3, 0], ['03-through-india-gate', 0, 1, .33], ['04-mumbai', 1, .4, 0], ['05-train', 2, .3, 0], ['06-hyderabad', 3, .95, 0], ['07-through-charminar', 3, 1, .3], ['08-hampi', 4, .4, 0], ['09-thanjavur', 5, .4, 0], ['10-kerala', 6, .35, 0], ['11-rameswaram', 7, .7, 0], ['12-bridge', 8, .5, 0], ['13-kanyakumari', 9, 1, 0]]
;(async () => {
  const { url, stop } = await serve(0), b = await chrome(); fs.mkdirSync(OUT, { recursive: true })
  await Promise.all([['laptop', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]].map(async ([kind, o]) => {
    const p = await (await b.newContext(o)).newPage(); await p.goto(url); await p.waitForFunction('window.dim')
    for (const [n, ...at] of STOPS) { await p.evaluate((a) => dim.at(...a), at); await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${n}-${kind}.jpg`, type: 'jpeg', quality: 78 }) }
    await p.goto(url + 'photos.html'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/14-credits-${kind}.jpg`, type: 'jpeg', quality: 78 })
  }))
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage(), plain = path.join(__dirname, '../../apps/web/assets/plain')
  await p.route('**/js/places.js', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: await a.text() + '\nPLACES.forEach((p) => { p.sheets = p.sheets.filter((s) => !s.words); });' }) })
  await p.goto(url); await p.waitForFunction('window.dim'); await p.addStyleTag({ content: 'body > *:not(canvas) { opacity: 0 !important }' })
  for (const [k, n] of [['delhi', 0], ['mumbai', 1], ['train', 2], ['hyderabad', 3], ['hampi', 4], ['thanjavur', 5], ['kerala', 6], ['rameswaram', 7], ['bridge', 8], ['kanyakumari', 9]]) {
    await p.evaluate((n) => dim.at(...n), [n, [2, 6].includes(n) ? .3 : .5, 0]); await p.waitForTimeout(150); const png = (await p.screenshot()).toString('base64')
    const webp = await p.evaluate(async (d) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob()), c = new OffscreenCanvas(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: .74 })).arrayBuffer())] }, png); fs.writeFileSync(`${plain}/${k}.webp`, Buffer.from(webp))
  }
  await b.close(); stop(); console.log(fs.readdirSync(OUT).length + ' pictures')
})()
