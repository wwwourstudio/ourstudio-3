import test from 'node:test'
import assert from 'node:assert/strict'
import { checkedCssValue, cssProperty, displayCssValue, isWritableCssKey } from '../src/graphParameterStyles'
test('canonical property names and allowed bounded values',()=>{
 assert.equal(cssProperty('backgroundColor'),'background-color')
 assert.equal(cssProperty('fontSize'),'font-size')
 assert.equal(cssProperty('gridColumns'),'--os-grid-cols')
 assert.equal(checkedCssValue('padding','22px'),'22px')
 assert.equal(checkedCssValue('backgroundColor','#000000'),'#000000')
 assert.equal(checkedCssValue('margin','0 12px 22px'),'0 12px 22px')
 assert.equal(checkedCssValue('letterSpacing','-0.08em'),'-0.08em')
 assert.equal(isWritableCssKey('fontFamily'),false)
 assert.equal(isWritableCssKey('transform'),false)
})
test('no arbitrary CSS or extreme values; asset reference is never displayed',()=>{
 for(const invalid of ['22px;color:red','url(https://example.invalid/token)','-1px','99999px','calc(2px + 3px)','32px !important','<script>','22px\\n;','0px 1px 2px 3px 4px'])assert.equal(checkedCssValue('padding',invalid),null)
 for(const invalid of ['#fff','rgb(1,2,3)','var(--x)','red','transparent','url(x)'])assert.equal(checkedCssValue('backgroundColor',invalid),null)
 assert.equal(checkedCssValue('fontSize','200px'),null)
 assert.equal(checkedCssValue('opacity','1.2'),null)
 assert.equal(displayCssValue('url("https://example.invalid/private")'),'[asset reference]')
 assert.equal(displayCssValue('data:thing'),'[asset reference]')
})
