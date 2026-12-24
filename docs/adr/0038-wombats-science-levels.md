# ADR 0038: Wombats' High School and University levels: oracles, algebra lines, science diagrams

- **Status:** Accepted
- **Date:** 2026-12-22
- **Decided in:** prompt 15b (Wombats & Other Problems, High School and University), stage 1

## Context

Wombats' problem engine (prompt 15) was built for Primary and Middle School: a generator writes a problem as data,
the relation as residual equations, and an independent numeric solver proves each problem has the answer it claims,
one unknown at a time. Prompt 15b adds High School and University: simultaneous equations, quadratics, growth and
decay, trigonometry, kinematics, forces, heat, electricity, and at University calculus, differential equations, pipe
flow, fins and transient conduction. Five things did not fit:

1. **A wrong physics or calculus answer teaches something false.** The residual solver checks that the stated
   numbers satisfy the stated equations. If the equations themselves are wrong (a fin formula with a slip in it),
   the solver agrees with the mistake.
2. **Simultaneous equations** have no equation with a single unknown, so the chain solver stops.
3. **The worked solution is all arithmetic.** At these levels the reader needs the algebra: the derivative, the
   rearranged formula, the substitution.
4. **The walk's "put the numbers in" stage** made its wrong choices by swapping an operator. For `cosh(m(L − x))`
   that gives nothing a student would write.
5. **The pictures.** The diagram union had no graphs, vectors, circuits, force diagrams, heat gradients or flow
   profiles; the units had no newtons, watts, pascals or kelvin.

## Decision

1. **Oracles.** Every High School and University generator has an oracle (`lib/wombats/oracles/<level>/<topic>.ts`):
   a function that reads only the problem's stated quantities (`the`, `si`, which refuse worked-out ones) and reaches
   the asked value by a different road: numerical integration where the generator used an antiderivative, an ODE
   stepper where it used the closed form, shooting for a fin's boundary-value problem, a finite-difference grid for
   transient conduction, a time-stepped simulation for motion, a search where it used algebra. The tools are in
   `oracles/numeric.ts`. `check:wombats` fails a generator without an oracle, and a problem whose oracle disagrees
   (a part in a thousand unless the oracle asks for a looser share, never looser than five in a thousand). Oracles
   never import generator code, and the game never imports oracles.
2. **Blocks of equations.** When no equation has a single unknown, `solveChain` looks for two or three pending
   equations in as many unknowns and solves them together by Newton's method from a spread of starting points,
   keeping every distinct solution; more than one in range makes the problem ambiguous, as a second root does now.
3. **`Step.show`**, an optional line of algebra shown before the arithmetic ("dA/dx = 120 − 4x"). It is read, not
   evaluated; the arithmetic after it is still checked. `evaluate` gains the functions these levels use (trig in
   radians with `30°` for degrees, inverse trig in degrees as a calculator in degree mode, `ln`, `log`, `exp`, the
   hyperbolic functions, `erf`, `erfc`), π and e, implicit multiplication ("2π", "3x") and named variables, so a
   graph's curve is written in the same notation as the steps and plotted by the same reader.
4. **`Step.wrong`**, optional wrong ways of putting the numbers in, each with its reason, written by the generator.
   The walk uses them before falling back to swapped operators.
5. **New diagram kinds** (`graph`, `vectors`, `circuit`, `forces`, `heat`, `pipe`, and angle labels on `triangle`),
   **new props** (the welded plate, the pipe section, the cone tank and twenty more), **new units** (forces, energy,
   power, pressure, current, voltage, resistance, flow, rates, a temperature difference in kelvin, the material
   constants), a cited table of material constants (`lib/wombats/data/materials.ts`), and **standard form** for very
   small and very large numbers, both shown ("1.5 × 10⁻⁵") and typed ("1.5e-5").

Also in this change, from the review of prompt 15: one rounding rule for every number inside a worked step (two
decimals, or three significant figures below one; `tidy.ts`), and a check that every prop in a picture is one the
story's own words name.

## Consequences

- Adding a High School or University generator means writing its oracle too; the check refuses it otherwise.
  An oracle is usually shorter than the generator, and it is where a wrong formula gets caught.
- Steps above Middle School are checked against their own written arithmetic to 1% (rounded inputs), not 0.2%; the
  oracle and the solver still check the answer itself tightly.
- Expression answers ("which is the derivative?") have a place in the types (`Answer.choice` with an optional value)
  and the checker (an oracle may answer with a choice index); the book's choice-answer line arrives with the
  generators that need it.
