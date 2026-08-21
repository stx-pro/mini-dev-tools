'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const authority = fs.readFileSync(path.join(root, 'data/record-log-authority.tsv'), 'utf8').trim().split(/\r?\n/);
const implementation = fs.readFileSync(path.join(root, 'data/google-sheets-implementation-log.tsv'), 'utf8').trim().split(/\r?\n/);

const match = app.match(/const AUTHORITY_COLUMNS = \[([\s\S]*?)\n  \];/);
assert.ok(match, 'AUTHORITY_COLUMNS must be present in app.js');
const appColumns = Function(`return [${match[1]}]`)();
const authorityColumns = authority[0].split('\t');
assert.deepEqual(appColumns, authorityColumns);
authority.forEach((row, index) => assert.equal(row.split('\t').length, 27, `authority row ${index + 1}`));
implementation.forEach((row, index) => assert.equal(row.split('\t').length, 11, `implementation row ${index + 1}`));

console.log('schema tests passed');
