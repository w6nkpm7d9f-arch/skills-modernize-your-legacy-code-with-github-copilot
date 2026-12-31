'use strict';

const { createInterface } = require('node:readline/promises');

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_AMOUNT_CENTS = 99_999_999;

function parseAmount(input) {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) {
    return { ok: false };
  }

  const whole = Number(match[1]);
  const fractional = Number((match[2] ?? '').padEnd(2, '0'));
  const cents = whole * 100 + fractional;
  if (cents > MAX_AMOUNT_CENTS) {
    return { ok: false };
  }

  return { ok: true, cents };
}

function formatAmount(cents) {
  const whole = Math.floor(cents / 100);
  const fractional = cents % 100;
  return `${String(whole).padStart(6, '0')}.${String(fractional).padStart(2, '0')}`;
}

function createAccount() {
  let balanceCents = INITIAL_BALANCE_CENTS;

  return {
    getBalance() {
      return balanceCents;
    },
    credit(amountCents) {
      if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > MAX_AMOUNT_CENTS) {
        return 'invalid-amount';
      }
      if (balanceCents + amountCents > MAX_AMOUNT_CENTS) {
        return 'balance-limit';
      }

      balanceCents += amountCents;
      return 'credited';
    },
    debit(amountCents) {
      if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > MAX_AMOUNT_CENTS) {
        return 'invalid-amount';
      }
      if (balanceCents < amountCents) {
        return 'insufficient-funds';
      }

      balanceCents -= amountCents;
      return 'debited';
    },
  };
}

async function runAccountApp(input = process.stdin, output = process.stdout) {
  const terminal = createInterface({ input });
  const lines = terminal[Symbol.asyncIterator]();
  const account = createAccount();
  let running = true;

  async function ask(prompt) {
    output.write(prompt);
    const { value, done } = await lines.next();
    return done ? null : value.trim();
  }

  try {
    while (running) {
      output.write('--------------------------------\n');
      output.write('Account Management System\n');
      output.write('1. View Balance\n');
      output.write('2. Credit Account\n');
      output.write('3. Debit Account\n');
      output.write('4. Exit\n');
      output.write('--------------------------------\n');

      const choice = await ask('Enter your choice (1-4): ');
      if (choice === null) {
        break;
      }

      switch (choice) {
        case '1':
          output.write(`Current balance: ${formatAmount(account.getBalance())}\n`);
          break;
        case '2':
        case '3': {
          const operation = choice === '2' ? 'credit' : 'debit';
          const amountInput = await ask(`Enter ${operation} amount: `);
          if (amountInput === null) {
            running = false;
            break;
          }
          const parsed = parseAmount(amountInput);
          if (!parsed.ok) {
            output.write('Invalid amount. Enter up to 6 whole-number digits and 2 decimal places.\n');
            break;
          }

          const result = account[operation](parsed.cents);
          if (result === 'credited' || result === 'debited') {
            const verb = result === 'credited' ? 'credited' : 'debited';
            output.write(`Amount ${verb}. New balance: ${formatAmount(account.getBalance())}\n`);
          } else if (result === 'insufficient-funds') {
            output.write('Insufficient funds for this debit.\n');
          } else if (result === 'balance-limit') {
            output.write('Credit would exceed the maximum supported balance.\n');
          } else {
            output.write('Invalid amount.\n');
          }
          break;
        }
        case '4':
          running = false;
          break;
        default:
          output.write('Invalid choice, please select 1-4.\n');
      }
    }

    output.write('Exiting the program. Goodbye!\n');
  } finally {
    terminal.close();
  }
}

if (require.main === module) {
  runAccountApp().catch((error) => {
    console.error('Unable to run the accounting application:', error);
    process.exitCode = 1;
  });
}

module.exports = { createAccount, formatAmount, parseAmount, runAccountApp };
