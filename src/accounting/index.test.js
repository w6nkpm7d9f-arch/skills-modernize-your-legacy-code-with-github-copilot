'use strict';

const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const test = require('node:test');
const { runAccountApp } = require('./index');

async function runWithInput(inputText) {
  const input = new PassThrough();
  const output = new PassThrough();
  let transcript = '';

  output.setEncoding('utf8');
  output.on('data', (chunk) => {
    transcript += chunk;
  });
  input.end(inputText);

  await runAccountApp(input, output);
  return transcript;
}

test('ACC-001 displays the initial balance and returns to the menu', async () => {
  const output = await runWithInput('1\n4\n');

  assert.match(output, /Current balance: 001000\.00/);
  assert.equal((output.match(/Account Management System/g) || []).length, 2);
});

test('ACC-002 credits the balance and displays the result', async () => {
  const output = await runWithInput('2\n25.50\n4\n');

  assert.match(output, /Amount credited\. New balance: 001025\.50/);
});

test('ACC-003 allows a debit smaller than the balance', async () => {
  const output = await runWithInput('3\n250.00\n4\n');

  assert.match(output, /Amount debited\. New balance: 000750\.00/);
});

test('ACC-004 allows a debit equal to the balance', async () => {
  const output = await runWithInput('3\n1000.00\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test('ACC-005 rejects an unaffordable debit without changing the balance', async () => {
  const output = await runWithInput('3\n1000.01\n1\n4\n');

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('ACC-006 applies multiple transactions to the latest balance', async () => {
  const output = await runWithInput('2\n20.00\n3\n5.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001020\.00/);
  assert.match(output, /Amount debited\. New balance: 001015\.00/);
  assert.match(output, /Current balance: 001015\.00/);
});

test('ACC-007 reports invalid menu choices without changing the balance', async () => {
  const output = await runWithInput('9\n1\n4\n');

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('ACC-008 exits with a goodbye message and does not redisplay the menu', async () => {
  const output = await runWithInput('4\n');

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal((output.match(/Account Management System/g) || []).length, 1);
});

test('ACC-009 starts a new process with the initial in-memory balance', async () => {
  const firstRun = await runWithInput('2\n10.00\n4\n');
  const secondRun = await runWithInput('1\n4\n');

  assert.match(firstRun, /Amount credited\. New balance: 001010\.00/);
  assert.match(secondRun, /Current balance: 001000\.00/);
});

test('ACC-010 accepts zero-value transactions without changing the balance', async () => {
  const output = await runWithInput('2\n0.00\n3\n0.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test('ACC-011 rejects invalid amounts and credits that exceed the balance limit', async () => {
  const output = await runWithInput(
    '2\n-1.00\n2\nnot-money\n2\n1000000.00\n2\n999000.00\n1\n4\n',
  );

  assert.equal((output.match(/Invalid amount\./g) || []).length, 3);
  assert.match(output, /Credit would exceed the maximum supported balance\./);
  assert.match(output, /Current balance: 001000\.00/);
});
