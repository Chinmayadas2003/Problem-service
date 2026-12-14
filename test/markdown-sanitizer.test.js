const test = require('node:test');
const assert = require('node:assert/strict');
const sanitize = require('../src/utils/markdownSanitizer');

test('removes active content while preserving ordinary markdown', () => {
    const result = sanitize('# Title\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))\n\n[docs](https://example.com)');
    assert.match(result, /Title/);
    assert.match(result, /https:\/\/example\.com/);
    assert.doesNotMatch(result, /<script|javascript:|alert\(1\)/i);
});
