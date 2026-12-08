---
title: Skills
description: Reusable procedures that teach an agent how to use the graph and the knowledge tree.
---

A skill is a small markdown procedure an agent loads when a task matches it. Reins ships six, and adding your own is one folder and one file.

## Where skills live

```text
your-repo/
└── .agents/
    └── skills/
        ├── reins-context/
        │   └── SKILL.md
        ├── reins-decision/
        │   └── SKILL.md
        └── your-skill/
            └── SKILL.md
```

Commit them with the repository so every session and every teammate gets the same procedure. If your agent reads another directory, symlink it instead of keeping a second copy:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/.agents/skills/reins-context" ~/.claude/skills/reins-context
```

## What ships

| Skill | Use when |
| --- | --- |
| `reins-context` | Any task that touches code in a repository with a graph. |
| `reins-decision` | A durable decision or constraint is made, or found in code. |
| `reins-knowledge` | A task needs product intent, a component contract, or a local rule. |
| `reins-api-knowledge` | A backend needs its first C4 knowledge base. |
| `reins-knowledge-loop` | Business knowledge must be built in AI rounds. |
| `openspec-init` | A project has no `openspec/` directory yet. |

## Add a skill

1. Create the folder. The name is lowercase kebab case and matches the frontmatter.

   ```bash
   mkdir -p .agents/skills/reins-migration
   ```

2. Write `.agents/skills/reins-migration/SKILL.md`. Frontmatter has exactly `name` and `description`; the description says when to use it, not what it is.

   ```markdown
   ---
   name: reins-migration
   description: Use when a database migration changes a table another service reads. Finds callers first, then checks the knowledge tree for ownership rules.
   ---

   # reins-migration

   ## When to use

   - A migration renames, drops, or narrows a column.
   - Another service reads the table.

   ## Steps

   1. Run `reinss status`. Stop if the graph is stale and the user has not accepted it.
   2. Run `reinss callers <symbol> --depth 2` for every writer and reader.
   3. Run `reinss ask "<table> ownership"` and read the constraint nodes.
   4. Propose the migration and list every call site with `file:line`.
   5. Run `reinss check` before finishing.

   ## Stop conditions

   - The graph is missing. Ask the user to run `trail build`.
   - A constraint says the table is owned by another service. Ask, do not guess.

   ## Output

   - The migration, the call sites, and the constraint nodes that shaped it.
   ```

3. Make the agent load it. The repository `AGENTS.md` should say where skills live and that they are loaded before a matching task. Some harnesses read `.agents/skills` directly; others need the symlink above.

4. Verify. Start a session and ask a task that matches the description. If the agent does not mention the skill, the description is too vague or the path is wrong.

## Writing rules

- Triggers are observable: an error, a path, a change type. Not "when relevant".
- Every step has a command or a decision, no motivational text.
- State stop conditions. A skill that guesses is worse than no skill.
- The output is what the session must leave behind, not the process.

## Skills and the graph

`reins-context` is the load-bearing one. It replaces exploratory `grep` and file reading with `reinss search`, `reinss callers`, and `reinss ask`, then opens only the files the answer points to.

The knowledge skills never write accepted nodes. They propose into `.reins/knowledge/inbox/` and a human accepts.
