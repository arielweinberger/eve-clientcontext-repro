import { defineAgent } from "eve"
import { mockModel } from "eve/evals"

export default defineAgent({
  // Only needed so compaction can compile against a mock model.
  modelContextWindowTokens: 400_000,
  model: mockModel(({ messages }) => {
    const seen = messages
      .filter((m) => m.role === "user" && m.text.includes("CTX-"))
      .map((m) => m.text.match(/CTX-\d+/)?.[0] ?? "?")
    return `prompt contains ${seen.length} clientContext block(s): ${seen.join(", ")}`
  }),
})
