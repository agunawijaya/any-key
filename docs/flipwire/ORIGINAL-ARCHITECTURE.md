# Flipwire: how the original worked

Flip Flop is about eighty lines of BASIC. It keeps the line in a string array, one random number per puzzle, the
last number typed and a press count, and does everything else with jumps.

## The data

| Name | What it holds |
|---|---|
| `A$(0..20)` | The line: "X" or "O" in slots 1 to 10. Slot 0 is used but never printed or reset; slots 11 to 20 are unused |
| `Q` | The puzzle's random number, `RND(1)`, between 0 and 1 |
| `N` | The number typed, then reused for the partner slot |
| `M` | The last number pressed. Starts at 0 and is never cleared |
| `C` | Presses this puzzle |

## The press routine

```mermaid
flowchart TD
  In["Read N"] --> Int{"Whole number?"}
  Int -- no --> Bad["Refuse, ask again"]
  Int -- yes --> Eleven{"N = 11?"}
  Eleven -- yes --> NewQ["New puzzle: new Q, C = 0 (M kept)"]
  Eleven -- no --> Big{"N > 11?"}
  Big -- yes --> Bad
  Big -- no --> Zero{"N = 0?"}
  Zero -- yes --> Reset["X's back in slots 1..10 (C, M, slot 0 kept)"]
  Zero -- no --> Same{"N = M?"}
  Same -- no --> SetM["M = N"] --> Flip1["Flip slot N"] --> F1["Partner from formula 1"]
  Same -- yes --> Flip2["Flip slot N"] --> F2["Partner from formula 2"]
  F1 --> Part["Flip the partner slot"]
  F2 --> Part
  Part --> Self{"Partner was O and partner = M?"}
  Self -- yes --> Again["Work the partner out again and flip again"] --> Part
  Self -- no --> Show["Print the line, C = C + 1"]
  Show --> Done{"Slots 1..10 all O?"}
  Done -- no --> In
  Done -- yes --> Verdict{"C > 12?"}
  Verdict -- no --> Praise["Praise"]
  Verdict -- yes --> Nudge["Try harder"]
```

A negative N gets past every check and stops the program when it looks up `A$(N)`.

## The two formulas

Both take the fractional part of an expression and keep its first decimal digit:

```mermaid
flowchart LR
  Q["Q (per puzzle)"] --> R1
  N["N (pressed)"] --> R1["R = TAN(Q + N/Q - N) - SIN(Q/N) + 336 SIN(8N)"]
  Q --> R2
  N --> R2["R = 0.592 / TAN(Q/N + Q) / SIN(2N + Q) - COS(N)"]
  R1 --> D["partner = INT(10 * (R - INT(R)))"]
  R2 --> D
  D --> S["slot 0..9"]
```

The first is used on an ordinary press, the second when N equals the last number pressed. The `336*SIN(8N)` term
swings by hundreds as N changes, so the digit looks random; it is the same for the same Q and N every time.

## The odd consequences

- **Slot 0** is a full member of the wiring, but invisible and irrelevant to the win.
- **Position 10** can't be anyone's partner.
- **A self-wired position** goes round the "partner was O and partner = M" loop and always ends as O.
- **The second wiring survives a reset and a new puzzle**, because `M` is never cleared.
