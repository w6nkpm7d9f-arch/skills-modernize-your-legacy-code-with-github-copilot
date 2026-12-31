# COBOL Student Account Program

This directory documents the COBOL account-management example in
[`src/cobol/`](../src/cobol/). The program provides a menu for viewing and
updating a single student account balance.

## Node.js application

The migrated application is in [`src/accounting/`](../src/accounting/) and
combines the menu, account operations, and in-memory balance storage in
`index.js`. It requires Node.js 18 or newer and uses only Node.js built-in
modules; install the package prerequisites and start it from the application
directory:

```sh
cd src/accounting
npm install
npm start
```

The Node.js version retains the four menu options, starts each run with a
`1000.00` balance, and does not persist balances between runs. It accepts
amounts with up to six whole-number digits and two decimal places. A credit
that would exceed the balance field's maximum is rejected to avoid overflow.

## COBOL files

### `main.cob` — `MainProgram`

Entry point and user interface. It displays the account menu, reads the
student's choice, and calls `Operations` with one of three six-character
operation codes: `TOTAL ` (view balance), `CREDIT` (add funds), or `DEBIT `
(withdraw funds). Choice 4 exits; any other choice displays an invalid-choice
message.

### `operations.cob` — `Operations`

Performs the requested account action:

- `TOTAL ` reads the stored balance and displays it.
- `CREDIT` accepts an amount, reads the balance, adds the amount, writes the
  updated balance, and displays it.
- `DEBIT ` accepts an amount, reads the balance, and subtracts and writes the
  amount only when the balance is at least that large. Otherwise it reports
  insufficient funds without writing a new balance.

It communicates with `DataProgram` using `READ` and `WRITE` operation codes.
The account amount fields use `PIC 9(6)V99`, which represents up to six
whole-number digits and two implied decimal places.

### `data.cob` — `DataProgram`

Provides the balance storage used by `Operations`. Its `READ` operation copies
the stored balance to the caller; `WRITE` replaces the stored balance with the
caller's value. The balance starts at `1000.00` and is held in working storage
for the running program.

## Student account business rules

- The account starts with a balance of **1000.00**.
- Credits increase the balance by the entered amount.
- Debits are allowed only when the current balance is greater than or equal to
  the entered amount; an insufficient-funds debit leaves the stored balance
  unchanged.
- Viewing the balance does not modify it.
- The balance is held in the program's working storage; this code does not
  save account data to a file or database.
- The code does not explicitly validate that entered amounts are positive or
  within a business-defined limit.

## Application data flow

```mermaid
sequenceDiagram
    actor Student
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    loop Until the student selects Exit
        Main->>Student: Display menu
        Student->>Main: Enter choice
        alt View balance
            Main->>Ops: TOTAL
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops-->>Student: Display balance
        else Credit account
            Main->>Ops: CREDIT
            Ops-->>Student: Request credit amount
            Student->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Ops-->>Student: Display updated balance
        else Debit account
            Main->>Ops: DEBIT
            Ops-->>Student: Request debit amount
            Student->>Ops: Enter amount
            Ops->>Data: READ balance
            Data-->>Ops: Current balance
            alt Balance is sufficient
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Ops-->>Student: Display updated balance
            else Insufficient funds
                Ops-->>Student: Display insufficient-funds message
            end
        else Exit
            Main->>Main: Stop menu loop
        else Invalid choice
            Main-->>Student: Display invalid-choice message
        end
    end
    Main-->>Student: Display goodbye message
```
