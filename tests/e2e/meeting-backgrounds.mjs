/**
 * CitizenOne Online Meetings: the background picker, in the real room with a
 * fake camera. Runs before joining, so no LiveKit server is needed.
 *
 *   1. every built-in background really reaches the picture (pixels are read
 *      back from the preview video, not only the button state);
 *   2. the own view is mirrored with none/blur and not with a picture, so the
 *      CitizenOne logo reads the right way round;
 *   3. an own picture is used, survives a reload, and can be removed;
 *   4. a file that is not a picture, or a broken picture, gives a message and
 *      changes nothing;
 *   5. the choice survives a reload; Escape closes the picker; the button is
 *      off while the camera is off; nothing throws.
 *
 * The background processor needs WebGL: the Chrome flags below give it
 * software WebGL in headless mode.
 *
 * Run:  cd tests/e2e && CO_TOKEN='<token of a user with the meetings app>' npm run test:meeting-backgrounds
 * Env:  CO_TOKEN (required), CO_BASE_URL (default http://localhost:3001),
 *       CO_API_URL (default http://localhost:8001)
 */
import { chromium } from 'playwright-core'
import { deflateSync } from 'node:zlib'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3001'
const API = `${process.env.CO_API_URL || 'http://localhost:8001'}/api`
const CHOICE_KEY = 'citizenone.meeting.background'
const CUSTOM_KEY = 'citizenone.meeting.background.custom'
// The segmentation model needs a few frames to settle after a switch.
const SETTLE_MS = 2500

if (!TOKEN) {
    console.error('CO_TOKEN is required (see README.md)')
    process.exit(2)
}

const failures = []
const check = (ok, label) => {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
    if (!ok) failures.push(label)
}

async function api(path, method = 'GET', body) {
    const response = await fetch(`${API}${path}`, {
        method,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
        body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`)
    return response.status === 204 ? null : response.json()
}

/** A solid-colour PNG, built by hand so the test needs no image files. */
function solidPng(width, height, [r, g, b]) {
    const crcTable = Array.from({ length: 256 }, (_, n) => {
        let c = n
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        return c >>> 0
    })
    const crc = (buffer) => {
        let c = 0xffffffff
        for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
        return (c ^ 0xffffffff) >>> 0
    }
    const chunk = (type, data) => {
        const length = Buffer.alloc(4)
        length.writeUInt32BE(data.length)
        const body = Buffer.concat([Buffer.from(type), data])
        const sum = Buffer.alloc(4)
        sum.writeUInt32BE(crc(body))
        return Buffer.concat([length, body, sum])
    }
    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header.set([8, 2, 0, 0, 0], 8)
    const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3).map((_, i) => [r, g, b][i % 3])])
    const pixels = Buffer.concat(Array.from({ length: height }, () => row))
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0)),
    ])
}

const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
        '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    ],
})

let meeting
try {
    meeting = (await api('/user/meetings', 'POST', {
        title: 'E2E baggrunde',
        starts_at: new Date(Date.now() - 60_000).toISOString(),
        ends_at: new Date(Date.now() + 3_600_000).toISOString(),
        waiting_room: false,
        send_invites: false,
        participants: [],
    })).data

    const context = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: { width: 1440, height: 900 } })
    await context.addInitScript((token) => localStorage.setItem('_token', token), TOKEN)
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))

    const preview = page.locator('video').first()
    const picker = page.locator('[role=dialog]').filter({ has: page.locator('[data-background]') })
    const tile = (name) => picker.locator(`[data-background="${name}"]`)

    async function openRoom() {
        await page.goto(`${BASE}/meetings/${meeting.uuid}?join=1`, { waitUntil: 'networkidle', timeout: 90_000 })
        await page.locator('[data-background-toggle]').first().waitFor({ timeout: 60_000 })
        await page.waitForFunction(() => document.querySelector('video')?.videoWidth > 0, null, { timeout: 30_000 })
    }

    /** The average colour of the top-left corner of the picture that is shown. */
    async function cornerColour() {
        await page.waitForTimeout(SETTLE_MS)
        return preview.evaluate((video) => {
            const canvas = document.createElement('canvas')
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
            const context = canvas.getContext('2d')
            context.drawImage(video, 0, 0)
            const size = Math.round(canvas.width * 0.08)
            const data = context.getImageData(0, 0, size, size).data
            const sum = [0, 0, 0]
            for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c]
            return sum.map((value) => Math.round(value / (data.length / 4)))
        })
    }
    const mirrored = () => preview.evaluate((video) => video.classList.contains('-scale-x-100'))
    const stored = () => page.evaluate(([a, b]) => [localStorage.getItem(a), localStorage.getItem(b)], [CHOICE_KEY, CUSTOM_KEY])
    const choose = async (name) => {
        await tile(name).click()
        return cornerColour()
    }

    await openRoom()
    const camera = await cornerColour()
    check(await mirrored(), 'own view is mirrored with no background')

    await page.locator('[data-background-toggle]').first().click()
    check(await picker.isVisible(), 'background button opens the picker')
    check(await tile('none').getAttribute('aria-pressed') === 'true', '"none" is chosen at first')
    check(await picker.locator('[data-background="custom"]').count() === 0, 'no own-picture tile before one is uploaded')

    // 1 + 2. Each built-in picture reaches the video.
    const expected = {
        citizenone: ([r, g, b]) => r < 70 && g < 90 && b < 110 && b > r,
        light: ([r, g, b]) => r > 200 && g > 200 && b > 200,
        teal: ([r, g, b]) => g > r + 40 && b > r + 40,
        warm: ([r, g, b]) => r > 180 && r >= g && g >= b,
    }
    for (const [name, matches] of Object.entries(expected)) {
        const colour = await choose(name)
        check(matches(colour), `${name}: picture reaches the video (corner rgb ${colour})`)
        check(await tile(name).getAttribute('aria-pressed') === 'true', `${name}: tile shows as chosen`)
        check(!(await mirrored()), `${name}: own view not mirrored, so text reads the right way`)
        check((await stored())[0] === name, `${name}: choice remembered`)
    }

    const blurred = await choose('blur')
    check(await mirrored(), 'blur: own view mirrored again')
    check(!expected.citizenone(blurred) || expected.citizenone(camera), 'blur: the picture background is gone')

    const back = await choose('none')
    check(await mirrored(), 'none: own view mirrored')
    // Chrome's fake camera pulses in brightness, so compare the hue, not the level.
    const dominant = (rgb) => rgb.indexOf(Math.max(...rgb))
    check(dominant(back) === dominant(camera) && !Object.values(expected).some((matches) => matches(back)),
        `none: the plain camera picture is back (rgb ${back} vs ${camera})`)

    // 4. Refused files change nothing.
    await picker.locator('[data-background-upload]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
    check(await picker.locator('[data-background-error]').isVisible(), 'a text file gives a message')
    await picker.locator('[data-background-upload]').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not really a png') })
    check(await picker.locator('[data-background-error]').isVisible(), 'a broken picture gives a message')
    check(await tile('none').getAttribute('aria-pressed') === 'true', 'refused files leave the choice alone')
    check((await stored())[1] === null, 'refused files store nothing')

    // 3. An own picture (solid red) is used and kept.
    await picker.locator('[data-background-upload]').setInputFiles({ name: 'red.png', mimeType: 'image/png', buffer: solidPng(320, 180, [220, 20, 20]) })
    await tile('custom').waitFor({ timeout: 10_000 })
    const red = await cornerColour()
    check(red[0] > 150 && red[1] < 90 && red[2] < 90, `own picture reaches the video (rgb ${red})`)
    check(await picker.locator('[data-background-error]').count() === 0, 'a good picture clears the earlier message')
    const [choice, custom] = await stored()
    check(choice === 'custom' && custom?.startsWith('data:image/jpeg'), 'own picture kept in this browser as a JPEG')
    check(custom.length < 400_000, `own picture is small enough for localStorage (${custom.length} chars)`)

    // 5. The choice survives a reload.
    await openRoom()
    const afterReload = await cornerColour()
    check(afterReload[0] > 150 && afterReload[1] < 90, `own picture still used after reload (rgb ${afterReload})`)
    check(!(await mirrored()), 'own view still not mirrored after reload')

    await page.locator('[data-background-toggle]').first().click()
    await page.keyboard.press('Escape')
    // Escape is handled on the dialog: focus a tile first, as a keyboard user would.
    if (await picker.isVisible()) {
        await tile('none').focus()
        await page.keyboard.press('Escape')
    }
    check(!(await picker.isVisible()), 'Escape closes the picker')

    await page.locator('[data-background-toggle]').first().click()
    await picker.locator('[data-background-remove]').click()
    check(await picker.locator('[data-background="custom"]').count() === 0, 'own picture can be removed')
    check(await tile('none').getAttribute('aria-pressed') === 'true', 'removing the chosen picture goes back to none')
    check((await stored())[1] === null, 'removing the picture deletes it from the browser')

    // Camera off: the background button cannot be used.
    const cameraButton = page.locator('[data-background-toggle]').first().locator('xpath=preceding-sibling::button[1]')
    await cameraButton.click()
    check(await page.locator('[data-background-toggle]').first().isDisabled(), 'background button is off while the camera is off')
    check(await picker.count() === 0, 'picker closes when the camera goes off')

    check(errors.length === 0, `no uncaught errors${errors.length ? `: ${errors.join(' | ')}` : ''}`)
} catch (error) {
    failures.push(error.message)
    console.error(error)
} finally {
    if (meeting) await api(`/user/meetings/${meeting.uuid}`, 'DELETE').catch(() => {})
    await browser.close()
}

if (failures.length) {
    console.error(`\n${failures.length} check(s) failed`)
    process.exit(1)
}
console.log('\nall checks passed')
