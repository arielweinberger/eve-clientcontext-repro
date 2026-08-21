import { defineEval } from "eve/evals"

export default defineEval({
  description: "clientContext from earlier turns should not appear in later prompts",
  tags: ["repro"],
  async test(t) {
    for (const n of [1, 2, 3]) {
      const turn = await t.send(`Turn ${n}`, { clientContext: `CTX-${n}` })
      console.log(`turn ${n} ->`, turn.message)
    }
  },
})
