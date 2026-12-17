/**
 * Unit tests for the tooltip of a predefined dental text
 * (composables/journalTextTooltip.ts).
 *
 *   node --test tests/unit/journalTextTooltip.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { textTooltip } from '../../composables/journalTextTooltip.ts'

test('shows the text with … for what is filled in, then what it updates', () => {
    const content = '<p>Tand {tand}, flade {flade}: fyldning.</p> <p>Årsag: {ikke noteret | caries}</p><p>&nbsp;</p>'
    assert.equal(
        textTooltip(content, [{ label: 'På tandkortet', value: 'Fyldning' }, { label: 'På prisoverslaget', value: null }]),
        'Tand …, flade …: fyldning.\nÅrsag: …\nPå tandkortet: Fyldning',
    )
})

test('a plain text is shown as it is, without markup', () => {
    assert.equal(textTooltip('<p><strong>Plan</strong> &amp; aftale</p><ul><li>Et</li><li>To</li></ul>'), 'Plan & aftale\nEt\nTo')
    assert.equal(textTooltip(null), '')
})
