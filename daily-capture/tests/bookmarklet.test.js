'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../bookmarklet.txt'), 'utf8').trim();
assert.match(source, /^javascript:/);

let opened;
const context = {
  document: { title: 'Example capture' },
  location: { href: 'https://example.com/path?q=1' },
  getSelection: () => 'deliberately selected text',
  Date,
  JSON,
  encodeURIComponent,
  String,
  window: {
    open: (...args) => { opened = args; }
  }
};

vm.runInNewContext(source.slice('javascript:'.length), context);
assert.ok(opened, 'bookmarklet should open the dashboard');
assert.match(opened[0], /^https:\/\/stx-pro\.github\.io\/mini-dev-tools\/daily-capture\/#capture=/);
assert.equal(opened[1], 'stxpro-daily-capture');
assert.match(opened[2], /noopener,noreferrer/);

const fragment = opened[0].split('#capture=')[1];
const payload = JSON.parse(decodeURIComponent(fragment));
assert.equal(payload.title, 'Example capture');
assert.equal(payload.url, 'https://example.com/path?q=1');
assert.equal(payload.selection, 'deliberately selected text');
assert.match(payload.captured_at, /^\d{4}-\d{2}-\d{2}T/);
assert.equal(Object.keys(payload).sort().join(','), 'captured_at,selection,title,url');

console.log('bookmarklet tests passed');
