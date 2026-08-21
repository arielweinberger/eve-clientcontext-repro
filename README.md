# eve `clientContext` accumulation repro

Minimal reproduction for: `clientContext` is persisted into `session.history` despite being
documented as ephemeral, so every turn's context block replays in all later prompts.

No model credential required. `mockModel` is used purely to audit the prompt eve assembles.
No HITL, no approvals, no channel adapters.

## Run

```bash
npm install
npx eve eval
```

## Expected

Per `dist/src/client/types.d.ts` (`SendTurnOptions.clientContext`):

> Ephemeral client/page context for the next model call only.
>
> [...] it does not dispatch a turn by itself and **is never persisted to durable session history**.

Turn 3's prompt should contain only `CTX-3`:

```
turn 1 -> prompt contains 1 clientContext block(s): CTX-1
turn 2 -> prompt contains 1 clientContext block(s): CTX-2
turn 3 -> prompt contains 1 clientContext block(s): CTX-3
```

## Actual

Each turn's block is retained, so they accumulate for the life of the session:

```
turn 1 -> prompt contains 1 clientContext block(s): CTX-1
turn 2 -> prompt contains 2 clientContext block(s): CTX-1, CTX-2
turn 3 -> prompt contains 3 clientContext block(s): CTX-1, CTX-2, CTX-3
```

## Where it happens

The two doc comments in the package contradict each other, and the harness one matches
the implementation:

- `dist/src/client/types.d.ts`, `SendTurnOptions.clientContext`: "never persisted to durable session history"
- `dist/src/harness/types.d.ts`, `StepInput.context`: "Each entry is appended as a `role: "user"` message to `session.history` before the delivery message."

In `dist/src/harness/tool-loop.js` the turn's prompt array is seeded from `session.history`,
each context entry is pushed onto it as a user message, and that same array is handed to
`handleStepResult` as `promptMessages` and persisted:

```js
if (I?.context !== void 0 && B.deferredContext !== !0)
  for (let e of I.context) H.push({ content: e, role: `user` })
// ...
handleStepResult({ ..., promptMessages: H, ... })

// inside handleStepResult:
let oe = [...r, ...ae], D = { ...v, history: oe }
```

The next turn reseeds its messages from `session.history`, so the blocks compound.

## Versions

Reproduced on `eve@0.42.0` and `eve@0.20.0`. The context-push and history-persist code is
unchanged between them.

Related: vercel/eve#529 and vercel/eve#762 touched this same push site and shipped
`deferredContext` in 0.24.2, but that fix is about *ordering* during approval resume. The
persistence behaviour is unchanged, and this repro involves no HITL at all.
