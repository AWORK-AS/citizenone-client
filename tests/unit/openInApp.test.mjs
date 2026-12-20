/**
 * Unit tests for utils/openInApp.ts (Roadmap #280): a medicine QR code that opened in
 * a phone's browser offers the app; desktops and logged-in visitors keep today's flow.
 *
 *   node --test tests/unit/openInApp.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
    APP_STORE_URL, PLAY_STORE_URL, isUuid, isIosDevice, isAndroidDevice, isMobileDevice,
    shouldOfferApp, medicineLinks, smartAppBannerContent, storeButtons,
} from '../../utils/openInApp.ts'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const IPAD_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const DESKTOP_APP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) CitizenOne/2.1.0 Chrome/128.0.0.0 Electron/32.0.0 Safari/537.36'
const UUID = '9f1c2d3e-4b5a-4c6d-8e7f-0123456789ab'

describe('which device', () => {
    test('iPhone, Android and an iPad asking for the desktop site are mobile', () => {
        assert.equal(isIosDevice(IPHONE), true)
        assert.equal(isAndroidDevice(ANDROID), true)
        assert.equal(isIosDevice(IPAD_DESKTOP, 5), true)
        assert.equal(isMobileDevice(IPAD_DESKTOP, 5), true)
    })

    test('a Mac, Windows and the desktop app are not', () => {
        assert.equal(isMobileDevice(IPAD_DESKTOP, 0), false)
        assert.equal(isMobileDevice(WINDOWS), false)
        assert.equal(isMobileDevice(DESKTOP_APP, 0), false)
    })
})

describe('shouldOfferApp', () => {
    test('only a logged-out visitor on a phone or tablet', () => {
        assert.equal(shouldOfferApp({ userAgent: IPHONE, hasToken: false }), true)
        assert.equal(shouldOfferApp({ userAgent: ANDROID, hasToken: false }), true)
        assert.equal(shouldOfferApp({ userAgent: IPAD_DESKTOP, maxTouchPoints: 5, hasToken: false }), true)
    })

    test('a logged-in visitor and every desktop keep today\'s flow', () => {
        assert.equal(shouldOfferApp({ userAgent: IPHONE, hasToken: true }), false)
        assert.equal(shouldOfferApp({ userAgent: WINDOWS, hasToken: false }), false)
        assert.equal(shouldOfferApp({ userAgent: DESKTOP_APP, hasToken: false }), false)
    })
})

describe('links', () => {
    test('the app link, the web page and the login that returns to it', () => {
        assert.deepEqual(medicineLinks(UUID, 'https://app.citizenone.dk'), {
            app: `citizenone://citizens/${UUID}/medicine-journals`,
            web: `https://app.citizenone.dk/citizens/${UUID}/medicine-journals`,
            login: `/?redirect=%2Fcitizens%2F${UUID}%2Fmedicine-journals`,
        })
    })

    test('Safari\'s banner points the app at the same page', () => {
        assert.equal(smartAppBannerContent(UUID, 'https://app.citizenone.dk'),
            `app-id=6737061242, app-argument=https://app.citizenone.dk/citizens/${UUID}/medicine-journals`)
    })

    test('the store links are the app, not a country store', () => {
        assert.equal(APP_STORE_URL, 'https://apps.apple.com/app/id6737061242')
        assert.match(PLAY_STORE_URL, /id=com\.aworkAS\.CitizenOne$/)
    })

    test('the phone\'s own store comes first', () => {
        assert.deepEqual(storeButtons(IPHONE), ['ios', 'android'])
        assert.deepEqual(storeButtons(ANDROID), ['android', 'ios'])
    })

    test('only a well-formed uuid', () => {
        assert.equal(isUuid(UUID), true)
        assert.equal(isUuid('not-a-uuid'), false)
        assert.equal(isUuid(`${UUID}/../x`), false)
    })
})

describe('wiring', () => {
    test('the medicine page runs the check before it loads anything', () => {
        const page = fs.readFileSync(new URL('../../pages/citizens/[uuid]/medicine-journals.vue', import.meta.url), 'utf8')
        assert.match(page, /definePageMeta\(\{ middleware: \['medicine-open-in-app'\] \}\)/)
        const middleware = fs.readFileSync(new URL('../../middleware/medicine-open-in-app.ts', import.meta.url), 'utf8')
        assert.match(middleware, /localStorage\.getItem\('_token'\)/)
        assert.match(middleware, /navigateTo\(`\/open-in-app\/medicine\/\$\{uuid\}`, \{ replace: true \}\)/)
    })
})
