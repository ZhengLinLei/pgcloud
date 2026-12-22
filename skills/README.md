# skills/ — PgCloud skill for AI assistants

[`SKILL.md`](SKILL.md) teaches an AI assistant (Claude, ChatGPT, Gemini, Copilot…) how PgCloud works and how to operate it safely. It is written for the AI, not for people: dense, with rules, tables and API calls.

## Install or paste it

- **Any chat assistant**: copy the whole content of `SKILL.md` into the chat (or attach the file) and then say what you want.
- **Claude Code**: copy it as a personal skill, then ask for it by name (`/pgcloud`) or just talk about PgCloud:
  ```bash
  mkdir -p ~/.claude/skills/pgcloud && cp skills/SKILL.md ~/.claude/skills/pgcloud/SKILL.md
  ```
  Or per project: `.claude/skills/pgcloud/SKILL.md` in the repository where you work.
- **Other agents** with a "rules" or "system prompt" file: paste it there.

## Three ways to use it

| Mode | Say something like | The AI… |
|---|---|---|
| **Tutorial** | "Enséñame a desplegar PgCloud paso a paso" | explains one step at a time, gives the exact command or click path, says what success looks like and checks your output before going on. |
| **Delegate** | "Despliega un clúster de 3 capas en estos 3 servidores" | asks for the data it is missing (servers, SSH, architecture, image source…), shows a plan with the risk of each step, waits for your go-ahead on risky steps, runs it (shell, SSH or the launcher API) and verifies the result. |
| **Safeguard** | "Revisa este comando antes de que lo ejecute" | does not execute anything: it answers with a verdict (SAFE / CAUTION / BLOCK), the risk level, what to check first and a safer alternative. |

The safeguard rules are active in every mode: destructive actions (destroy, rebuild, deleting volumes or the launcher data) need a typed confirmation, apps must connect through PgBouncer / Pgpool-II, and secrets never go into the chat, files or URLs (the AI asks you to type them in the launcher or export them as environment variables).

Keep `SKILL.md` in step with the project when commands, API endpoints or defaults change.
