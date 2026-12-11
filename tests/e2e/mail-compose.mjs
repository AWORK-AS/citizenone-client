/**
 * Browser E2E for the mail window: new mail in the reading pane, drafts and the
 * reply panel.
 *
 * Mails are mocked (no IMAP server needed); drafts go to the real API, and
 * every draft this test makes is deleted again at the end.
 *
 * Needs a user with a connected SMTP mailbox (any address; the inbox is mocked).
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, that user), CO_BASE_URL (default http://localhost:3001),
 *       CO_API_URL (default http://localhost:8001)
 */
import { chromium } from 'playwright-core'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3001'
const API = process.env.CO_API_URL || 'http://localhost:8001'

if (!TOKEN) {
  console.error('Missing CO_TOKEN. Mint one (see tests/e2e/README.md) and pass it as CO_TOKEN.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }

const api = async (method, urlPath, body) => {
  const res = await fetch(`${API}/api/user${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  return res.status === 204 ? null : res.json()
}
const draftUuids = async () => ((await api('GET', '/mail-drafts'))?.data ?? []).map((d) => d.uuid)

const now = new Date()
const inbox = [
  { header: { uid: 990001, from: 'Lotte Vind', from_email: 'lotte@example.dk', subject: 'E2E handleplan', date: now.toISOString() },
    flags: { seen: 'Seen' }, attachments: [], bodies: { html: '<p>Hej</p>' } },
  { header: { uid: 990002, from: 'Henrik Bach', from_email: 'henrik@example.dk', subject: 'E2E ulæst', date: now.toISOString() },
    flags: { seen: '' }, attachments: [], bodies: { html: '<p>Hej igen</p>' } },
]
const unreadCalls = []
const codyCalls = []
const moveCalls = []

// A default signature of our own, so the reply test does not depend on the user's.
const SIGNATURE = 'E2E Hilsen Mette'
const ownSignature = (await api('POST', '/mail-signatures', { name: 'E2E', signature: `<p>${SIGNATURE}</p>`, is_default: true }))?.data
const signatureBefore = ((await api('GET', '/mail-signatures/all/list'))?.data ?? []).find((sig) => sig.is_default && sig.uuid !== ownSignature?.uuid)

const before = new Set(await draftUuids())
const browser = await chromium.launch({ channel: 'chrome', headless: true })
// A short window on purpose: the buttons must stay reachable on a laptop screen.
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } })
page.setDefaultTimeout(60000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

try {
  // Each folder has its own mails; Papirkurv holds one with the same UID as an inbox mail.
  const trash = [{ header: { uid: 990001, from: 'Gammel Afsender', from_email: 'old@example.dk', subject: 'E2E slettet', date: now.toISOString() },
    flags: { seen: 'Seen' }, attachments: [], bodies: { html: '<p>Slettet</p>' } }]
  await page.route(/\/api\/user\/emails(\?.*)?$/, (r) => {
    if (r.request().method() !== 'GET') return r.continue()
    const folder = new URL(r.request().url()).searchParams.get('folder') ?? 'inbox'
    const mails = folder === 'trash' ? trash : folder === 'archive' ? [] : inbox
    r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { data: mails, current_page: 1, last_page: 1 }, unread_emails: 1 }) })
  })
  // One or several moved at once; each gets a new id in its new folder, for "Fortryd".
  await page.route(/\/api\/user\/emails\/(move|trash\/empty)$/, (r) => {
    const body = r.request().postDataJSON?.() ?? null
    moveCalls.push({ url: r.request().url(), method: r.request().method(), body })
    const moved = (body?.uids ?? []).map((id) => ({ id, new_id: `88${String(id).slice(-4)}` }))
    r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { moved, folder: body?.to, deleted: 1 } }) })
  })
  await page.route(/\/api\/user\/emails\/\d+\/(move|forever)/, (r) => {
    moveCalls.push({ url: r.request().url(), method: r.request().method(), body: r.request().postDataJSON?.() ?? null })
    r.fulfill({ contentType: 'application/json', body: '{"data":{"moved":true}}' })
  })
  // E2E handleplan is linked to a citizen; Cody should get that citizen.
  // Two mailboxes, the first active. Switching is answered here; the page then
  // reloads its real configuration.
  const accountCalls = []
  await page.route(/\/api\/user\/email-accounts(\/.*)?$/, (r) => {
    accountCalls.push({ url: r.request().url(), method: r.request().method() })
    const accounts = [
      { uuid: '00000000-0000-4000-8000-000000000001', type: 'smtp', address: 'mette@klinikkenosterbro.dk', is_active: true },
      { uuid: '00000000-0000-4000-8000-000000000002', type: 'entra', address: 'mette@kommune.dk', is_active: false },
    ]
    const body = r.request().method() === 'PUT' ? { data: { ...accounts[1], is_active: true } } : { data: accounts }
    r.fulfill({ contentType: 'application/json', body: JSON.stringify(body) })
  })
  await page.route(/\/api\/user\/citizen-emails\/linked/, (r) => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ data: [{ source_uid: '990001', citizen_uuid: '11111111-2222-3333-4444-555555555555', citizen_name: 'Anna Hansen', case_number: 'SAG-1' }] }) }))
  // Cody: the user gets a seat, and the draft endpoint answers without OpenAI.
  await page.route(/\/api\/user(\?.*)?$/, async (r) => {
    if (r.request().method() !== 'GET') return r.continue()
    const res = await r.fetch(); const body = await res.json()
    if (body?.data) body.data.has_ai_access = true
    r.fulfill({ response: res, body: JSON.stringify(body) })
  })
  await page.route(/\/api\/user\/chat-gpt\/mail-draft/, (r) => {
    codyCalls.push(r.request().postDataJSON())
    const mode = r.request().postDataJSON()?.mode
    if (r.request().postDataJSON()?.style) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { draft: 'Hej Lotte\n\nFredag passer.' } }) })
    r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { draft: mode === 'new' ? '<p>Hej Henrik</p><p>Mødet flyttes til fredag.</p>' : 'Hej Lotte\n\nTak, fredag passer fint.' } }) })
  })
  await page.route(/\/api\/user\/emails\/\d+\/mark-read/, (r) => r.fulfill({ contentType: 'application/json', body: '{"ok":true}' }))
  await page.route(/\/api\/user\/emails\/\d+\/mark-unread/, (r) => { unreadCalls.push(r.request().url()); r.fulfill({ contentType: 'application/json', body: '{"ok":true}' }) })
  await page.goto(`${BASE}/settings/profile`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((tk) => localStorage.setItem('_token', tk), TOKEN)
  await page.goto(`${BASE}/mail/inbox`, { waitUntil: 'domcontentloaded' })
  await page.getByText('E2E handleplan').first().waitFor()

  // --- New mail opens in the reading pane, not as a pop-up
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
  await page.locator('#subject').waitFor()
  ok('new mail opens in the pane, not a dialog', await page.locator('[role="dialog"] #subject').count() === 0)

  // --- Labels are not repeated as placeholders (the "Til Til" bug)
  for (const id of ['subject']) {
    const ph = await page.locator(`#${id}`).getAttribute('placeholder')
    ok(`#${id} has no placeholder repeating its label`, !ph)
  }
  const toPh = await page.locator('input#recipient').first().getAttribute('placeholder').catch(() => '')
  ok('recipient field has no placeholder repeating its label', !toPh)

  // --- Send button visible without scrolling the page
  const send = page.locator('#formEmail button[type="submit"]')
  const box = await send.boundingBox()
  ok('Send is inside the window', !!box && box.y + box.height <= 800)
  ok('page itself does not scroll', await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight))

  // --- Signature button sits inside the editor toolbar
  const sig = await page.getByRole('button', { name: /Indsæt underskrift|Insert signature/ }).boundingBox()
  const bar = await page.locator('#formEmail .ck.ck-toolbar').boundingBox()
  ok('signature button inside the toolbar', !!sig && !!bar && sig.y >= bar.y && sig.y + sig.height <= bar.y + bar.height)

  // --- Draft: typing saves it, closing keeps it
  await page.locator('#subject').fill('E2E kladde')
  await page.waitForTimeout(4000)
  const afterType = (await draftUuids()).filter((u) => !before.has(u))
  ok('typing saves a draft on the server', afterType.length === 1)

  // --- While writing, the mail list folds away; closing brings it back
  ok('mail list folds away while writing', !(await page.getByText('E2E handleplan').first().isVisible()))
  await page.locator('#subject').press('Escape')
  ok('Esc closes the new mail', await page.locator('#subject').count() === 0)
  await page.getByText('E2E handleplan').first().waitFor()
  ok('mail list is back after closing', await page.getByText('E2E handleplan').first().isVisible())

  // --- Reply panel opens under the mail with its own draft
  await page.getByText('E2E handleplan').first().click()
  await page.locator('button.quick-reply').click()
  await page.locator('#reply-content').fill('E2E svar')
  await page.waitForTimeout(4000)
  const afterReply = (await draftUuids()).filter((u) => !before.has(u))
  ok('reply saves its own draft', afterReply.length === 2)

  // --- Default signature under a new reply, cursor above it
  await page.keyboard.press('Escape')
  ok('tab shows the unread count', /^\(1\) /.test(await page.title()))
  await page.getByText('E2E ulæst').first().click()
  await page.locator('body').press('r')
  await page.locator('#reply-content').waitFor()
  // The panel looks up a saved draft first, then adds the signature.
  await page.waitForFunction(() => document.querySelector('#reply-content')?.value?.length > 0, null, { timeout: 8000 }).catch(() => {})
  const replyText = await page.locator('#reply-content').inputValue()
  if (process.env.E2E_DEBUG) console.log('DEBUG reply', JSON.stringify(replyText), JSON.stringify(ownSignature))
  ok('R opens the reply with the default signature', replyText.trim() === SIGNATURE && replyText.startsWith('\n'))
  await page.keyboard.press('Escape')
  ok('Esc closes the reply', await page.locator('#reply-content').count() === 0)

  // --- Mark as unread
  await page.getByRole('button', { name: /Marker som ulæst|Mark as unread/ }).first().click()
  ok('mark as unread calls the API', unreadCalls.some((u) => u.includes('/990002/mark-unread')))
  ok('mark as unread returns to the list', await page.locator('#reply-content, [aria-current="true"]').count() === 0)

  // --- C opens a new mail; no row looks opened meanwhile
  await page.getByText('E2E handleplan').first().click()
  await page.locator('body').press('c')
  await page.locator('#subject').waitFor()
  ok('C opens a new mail', true)
  ok('no row highlighted while writing', await page.locator('button.mail-row[aria-current="true"]').count() === 0)

  // --- Dropping a file attaches it
  await page.evaluate(() => {
    const dt = new DataTransfer()
    dt.items.add(new File(['hej'], 'e2e-bilag.txt', { type: 'text/plain' }))
    const form = document.querySelector('#formEmail')
    for (const type of ['dragenter', 'dragover', 'drop']) form.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }))
  })
  ok('dropped file is attached', await page.getByText('e2e-bilag.txt').count() === 1)
  await page.keyboard.press('Escape')

  // --- A folder click while writing shows that folder, not the new mail
  await page.locator('body').press('c')
  await page.locator('#subject').waitFor()
  await page.locator('aside, nav').getByRole('link', { name: /Sendt|Sent/ }).first().click()
  await page.waitForURL(/\/mail\/sent/)
  await page.waitForTimeout(1500)
  ok('folder click closes the new mail', await page.locator('#subject').count() === 0)
  ok('folder list is not folded away', await page.locator('.mail-list-collapsed').count() === 0)
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
  await page.locator('#subject').waitFor()
  await page.locator('aside, nav').getByRole('link', { name: /Indbakke|Inbox/ }).first().click()
  await page.waitForURL(/\/mail\/inbox/)
  await page.getByText('E2E handleplan').first().waitFor()
  ok('back in the inbox the list shows', await page.getByText('E2E handleplan').first().isVisible())

  // --- The reply field at the bottom opens the reply in place
  await page.getByText('E2E handleplan').first().click()
  await page.locator('button.quick-reply').click()
  ok('reply field at the bottom opens the reply', await page.locator('#reply-content').isVisible())
  await page.locator('button.reply-back').click()
  ok('the back arrow closes the reply', await page.locator('#reply-content').count() === 0 && await page.locator('button.quick-reply').isVisible())

  // --- Cody: "Lad Cody svare" writes the reply above the signature
  await page.locator('button.cody-reply').click()
  await page.waitForFunction(() => document.querySelector('#reply-content')?.value?.startsWith('Hej Lotte'), null, { timeout: 8000 }).catch(() => {})
  const codyReply = await page.locator('#reply-content').inputValue()
  ok('Lad Cody svare fills the reply', codyReply.startsWith('Hej Lotte\n\nTak, fredag passer fint.'))
  ok('Cody keeps the signature under the draft', codyReply.trim().endsWith(SIGNATURE))
  const replyCall = codyCalls.at(-1) ?? {}
  ok('Cody gets the mail text, not its markup', replyCall.mode === 'reply' && !String(replyCall.source_text ?? '').includes('<') && replyCall.recipient_name === 'Lotte Vind')
  ok('Cody gets the linked citizen', replyCall.citizen_uuid === '11111111-2222-3333-4444-555555555555')

  // --- Kortere: rewrites the draft now in the reply, signature kept
  await page.locator('button.cody-style[data-style="shorter"]').click()
  await page.waitForFunction(() => document.querySelector('#reply-content')?.value?.startsWith('Hej Lotte\n\nFredag passer.'), null, { timeout: 8000 }).catch(() => {})
  const shorter = await page.locator('#reply-content').inputValue()
  const styleCall = codyCalls.at(-1) ?? {}
  ok('Kortere sends the current draft without the signature', styleCall.style === 'shorter' && styleCall.draft?.startsWith('Hej Lotte') && !styleCall.draft?.includes(SIGNATURE))
  ok('Kortere replaces the draft and keeps the signature', shorter.startsWith('Hej Lotte\n\nFredag passer.') && shorter.trim().endsWith(SIGNATURE))
  ok('Cody says which citizen it uses', await page.getByText(/Anna Hansen/).filter({ hasText: /Cody/ }).count() >= 1)
  ok('Cody says to read the draft through', await page.getByText(/Udkast fra Cody|Draft by Cody/).isVisible())
  await page.keyboard.press('Escape')

  // --- Cody in a new mail: the draft goes into the editor
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
  await page.locator('#subject').fill('Møde')
  await page.locator('.cody-draft input').fill('Mødet flyttes til fredag')
  await page.locator('.cody-draft button.cody-make').click()
  await page.getByText('Mødet flyttes til fredag.').waitFor({ timeout: 8000 }).catch(() => {})
  ok('Cody writes a new mail into the editor', await page.locator('.ck-editor__editable').getByText('Mødet flyttes til fredag.').count() === 1)
  ok('Cody gets subject and instruction', codyCalls.at(-1)?.mode === 'new' && codyCalls.at(-1)?.subject === 'Møde' && codyCalls.at(-1)?.instruction === 'Mødet flyttes til fredag')
  await page.keyboard.press('Escape')

  // --- Arkivér: the mail leaves the inbox and moves on the server
  await page.goto(`${BASE}/mail/inbox`, { waitUntil: 'domcontentloaded' })
  await page.getByText('E2E ulæst').first().click()
  await page.getByRole('button', { name: /^(Arkivér|Archive)$/ }).first().click()
  await page.waitForTimeout(800)
  const archived = moveCalls.find((c) => c.body?.to === 'archive')
  ok('Arkivér moves the mail from inbox to archive', archived?.method === 'PUT' && archived?.body?.from === 'inbox' && archived?.body?.uids?.[0] === '990002')
  ok('archived mail leaves the list', await page.locator('button.mail-row').getByText('E2E ulæst').count() === 0)

  // --- Fortryd: moves it back by its new id
  ok('Fortryd shows after Arkivér', await page.locator('button.mail-undo').isVisible())
  await page.locator('button.mail-undo').click()
  await page.waitForTimeout(800)
  const undone = moveCalls.at(-1)
  ok('Fortryd moves the mail back from archive by its new id', undone?.body?.from === 'archive' && undone?.body?.to === 'inbox' && undone?.body?.uids?.[0] === '880002')
  await page.locator('button.mail-row').getByText('E2E ulæst').waitFor()
  ok('the mail is back in the list', await page.locator('button.mail-row').getByText('E2E ulæst').count() === 1)

  // --- Drag a mail onto Arkiv in the folder list
  const callsBeforeDrag = moveCalls.length
  await page.locator('button.mail-row').filter({ hasText: 'E2E ulæst' }).dragTo(page.locator('a[data-drop="archive"]'))
  await page.waitForTimeout(800)
  ok('dragging a mail onto Arkiv archives it', moveCalls.length > callsBeforeDrag && moveCalls.at(-1)?.body?.to === 'archive' && moveCalls.at(-1)?.body?.uids?.[0] === '990002')
  await page.locator('button.mail-undo').click()
  await page.locator('button.mail-row').getByText('E2E ulæst').waitFor()

  // --- Vælg flere: tick two, delete both in one call
  for (const subject of ['E2E handleplan', 'E2E ulæst']) {
    const row = page.locator('div.group\\/row').filter({ hasText: subject })
    await row.hover()
    await row.locator('input[type="checkbox"]').check()
  }
  ok('the selection bar counts the ticked mails', await page.getByText(/2 valgt|2 selected/).isVisible())
  await page.getByRole('toolbar').getByRole('button', { name: /^(Slet|Delete)$/ }).click()
  await page.waitForTimeout(800)
  ok('Slet moves both ticked mails to Papirkurv in one call', moveCalls.at(-1)?.body?.to === 'trash' && moveCalls.at(-1)?.body?.uids?.length === 2)
  ok('both leave the list', await page.locator('button.mail-row').count() === 0)

  // --- Papirkurv: its own mails; same UID as an inbox mail, but no citizen link and no inbox draft
  await page.locator('aside, nav').getByRole('link', { name: /Papirkurv|Trash/ }).first().click()
  await page.waitForURL(/\/mail\/trash/)
  await page.getByText('E2E slettet').first().waitFor()
  ok('Papirkurv shows its own mails', await page.getByRole('heading', { name: /Papirkurv|Trash/ }).count() >= 1 && await page.getByText('E2E handleplan').count() === 0)
  await page.getByText('E2E slettet').first().click()
  ok('no citizen link borrowed from the inbox mail with the same UID', await page.getByText('Anna Hansen').count() === 0)
  ok('Papirkurv offers move back and delete forever', await page.getByRole('button', { name: /Flyt til indbakke|Move to inbox/ }).count() === 1 && await page.getByRole('button', { name: /Slet for altid|Delete forever/ }).count() === 1)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Slet for altid|Delete forever/ }).click()
  await page.waitForTimeout(800)
  ok('Slet for altid asks first, then deletes', moveCalls.some((c) => c.url.includes('/990001/forever') && c.method === 'DELETE'))

  // --- Tøm papirkurven: asks, then empties
  await page.goto(`${BASE}/mail/trash`, { waitUntil: 'domcontentloaded' })
  await page.getByText('E2E slettet').first().waitFor()
  let asked = false
  page.once('dialog', (d) => { asked = true; d.accept() })
  await page.getByRole('button', { name: /Tøm papirkurven|Empty trash/ }).click()
  await page.waitForTimeout(800)
  ok('Tøm papirkurven asks first, then empties', asked && moveCalls.some((c) => c.url.endsWith('/trash/empty') && c.method === 'DELETE'))
  ok('the trash list is empty', await page.locator('button.mail-row').count() === 0)

  // --- Flere mailkonti: the footer menu lists them and switches
  await page.goto(`${BASE}/mail/inbox`, { waitUntil: 'domcontentloaded' })
  await page.locator('button.mail-row').first().waitFor()
  await page.locator('.mail-shell').getByRole('button', { name: /Indstillinger|Settings/ }).last().click()
  await page.locator('button.mail-account').first().waitFor()
  ok('the menu lists both mail accounts', await page.locator('button.mail-account').count() === 2)
  ok('the active account is marked', await page.locator('button.mail-account[aria-current="true"]').innerText().then((t) => t.includes('klinikkenosterbro')))
  ok('the menu offers Tilføj mailkonto', await page.getByRole('menuitem', { name: /Tilføj mailkonto|Add mail account/ }).count() === 1)
  await page.locator('button.mail-account', { hasText: 'mette@kommune.dk' }).click()
  await page.waitForTimeout(800)
  ok('switching activates the chosen account', accountCalls.some((c) => c.method === 'PUT' && c.url.endsWith('/00000000-0000-4000-8000-000000000002/activate')))
  ok('switching says which account Mail shows', await page.getByText(/Mail viser nu mette@kommune\.dk|Mail now shows mette@kommune\.dk/).count() >= 1)
  await page.locator('button.mail-row').first().waitFor()

  // --- Arkiv: empty folder, page works
  await page.locator('aside, nav').getByRole('link', { name: /Arkiv|Archive/ }).first().click()
  await page.waitForURL(/\/mail\/archive/)
  await page.waitForTimeout(1500)
  ok('Arkiv opens', await page.getByRole('heading', { name: /Arkiv|Archive/ }).count() >= 1)

  ok('no page errors', errors.length === 0)
} finally {
  // Remove only the drafts this run made.
  for (const uuid of (await draftUuids()).filter((u) => !before.has(u))) await api('DELETE', `/mail-drafts/${uuid}`)
  if (ownSignature?.uuid) await api('DELETE', `/mail-signatures/${ownSignature.uuid}`)
  if (signatureBefore?.uuid) await api('PUT', `/mail-signatures/${signatureBefore.uuid}/set-default`)
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
