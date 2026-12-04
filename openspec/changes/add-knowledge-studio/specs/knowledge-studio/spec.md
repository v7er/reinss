# Knowledge Studio Specification

## Purpose

Give a person one surface to see the knowledge tree the way the repository is shaped, create and edit nodes under the template, review proposals, and see where knowledge and code disagree. The studio writes files, never a database, and it never writes an accepted node on an agent's behalf.

## ADDED Requirements

### Requirement: Browse knowledge as a component tree

The system SHALL render the knowledge tree as layers, components, and nodes derived from directories, and SHALL hide guidance files, index files, and the template from node listings.

#### Scenario: Opening a repository with a tree

- **WHEN** the user opens the studio for a repository that has `.reins/knowledge/template.md`
- **THEN** the tree groups nodes by declared layer and then by component directory
- **AND** files whose stem starts with `_`, `template.md`, `index.yaml`, and `index.json` are absent from the node list

#### Scenario: Empty and unlayered directories

- **WHEN** a directory contains no node
- **THEN** the studio does not render it as a node
- **AND** a directory with an index file and no node renders as an empty component with a warning

### Requirement: Create and edit a node against the template

The system SHALL provide a node editor with a frontmatter form, a markdown body, and the template guidance, and SHALL validate before writing.

#### Scenario: Creating a node

- **WHEN** the user creates a node and submits it
- **THEN** the file is written under `.reins/knowledge/` at the chosen component with valid frontmatter
- **AND** `created` and `updated` are set to the current date
- **AND** the write is atomic and leaves no partial file

#### Scenario: Failing validation

- **WHEN** the node misses a required field or declares an undeclared layer
- **THEN** the studio shows the field error with the template rule it violates
- **AND** no file is written
- **AND** the editor keeps the user's content

#### Scenario: Editing a node

- **WHEN** the user saves an existing node
- **THEN** `updated` changes and the rest of the body is preserved byte for byte
- **AND** the studio shows the diff before the save is final

### Requirement: Show local guidance while authoring

The system SHALL show every inherited `_` guidance file for the node's directory and SHALL distinguish guidance from nodes.

#### Scenario: Authoring inside a component with rules

- **WHEN** the user edits a node under a component that has `_rules.md`
- **THEN** the studio shows the component guidance and the tree-wide guidance
- **AND** the guidance is marked as guidance, not as a node
- **AND** guidance files are not editable through the node form

### Requirement: Review a proposal before acceptance

The system SHALL show a proposed node in `inbox/` with its diff, its validation result, and its unresolved links, and SHALL require an explicit human action to accept it.

#### Scenario: Accepting a proposal

- **WHEN** the user accepts a proposal
- **THEN** the file moves from `inbox/` to its component directory
- **AND** `status` becomes `accepted` and `updated` changes
- **AND** the result is a Git diff the user can inspect
- **AND** the studio does not commit

#### Scenario: Rejecting a proposal

- **WHEN** the user rejects a proposal
- **THEN** `status` becomes `rejected`
- **AND** the file remains in `inbox/`

### Requirement: Show knowledge and code drift

The system SHALL show a coverage state per component and SHALL explain each state in text.

#### Scenario: A stale component

- **WHEN** a node in a component links a symbol that changed after the node's `updated` date
- **THEN** the component shows a stale state
- **AND** the detail names the node, the link, and the current span

#### Scenario: A code area with no node

- **WHEN** a code area has no accepted node and is not below the configured minimum size
- **THEN** the studio lists it as unmapped
- **AND** offers the bootstrap action for that area

### Requirement: Bootstrap a tree from an existing repository

The system SHALL generate a proposed tree from the repository filesystem, SHALL preview it by default, and SHALL write only after an explicit confirmation.

#### Scenario: Previewing a bootstrap

- **WHEN** the user runs the bootstrap
- **THEN** the studio lists every component and node it would create and every path it skipped, with a reason
- **AND** nothing is written until the user confirms

#### Scenario: Writing a bootstrap

- **WHEN** the user confirms the bootstrap
- **THEN** every created node has `status: proposed`
- **AND** a node body contains only observed facts, with a TODO marker for intent
- **AND** no file outside `.reins/knowledge/` changes
- **AND** no commit is made

#### Scenario: No Trail graph

- **WHEN** the repository has no Trail graph
- **THEN** the bootstrap still plans nodes from the filesystem
- **AND** it does not build a graph on its own

### Requirement: Discuss a node

The system SHALL show the comment thread for a node and SHALL write a comment only after an explicit human action.

#### Scenario: Reading a thread

- **WHEN** the user opens a node that has comments in git notes
- **THEN** the studio lists each comment with author and timestamp
- **AND** a missing notes ref yields an empty thread, not an error

#### Scenario: Adding a comment

- **WHEN** the user submits a comment
- **THEN** the comment is appended to `refs/notes/reins` for the current commit
- **AND** the studio does not push or fetch Git refs
- **AND** a failure to write the git notes entry leaves the node and the editor untouched

### Requirement: Stay usable without the index or the network

The system SHALL keep authoring and browsing available offline and with the knowledge index absent.

#### Scenario: First query after clone

- **WHEN** the user opens the studio in a fresh clone with no `.reins/.cache/knowledge-index.json`
- **THEN** the studio builds the index from markdown and shows progress
- **AND** browsing and editing work before the build finishes

### Requirement: Keep large trees responsive

The system SHALL keep the tree interactive for trees up to 5,000 nodes.

#### Scenario: Expanding a large component

- **WHEN** the user expands a component in a tree of 5,000 nodes
- **THEN** the tree renders with virtualized rows
- **AND** the expansion completes without blocking input

#### Scenario: Keyboard use

- **WHEN** the user navigates the studio with a keyboard only
- **THEN** the tree, editor, validation panel, and thread are reachable in visual order
- **AND** every coverage dot has a text label

### Requirement: Apply a built-in knowledge template

The system SHALL ship built-in templates and SHALL keep an existing `template.md` instead of overwriting it.

#### Scenario: Listing templates

- **WHEN** the user runs `reinss knowledge init --list-templates`
- **THEN** the output names `default`, `minimal`, `c4`, and `domain` with a one-line purpose

#### Scenario: Applying the C4 template

- **WHEN** the user runs `reinss knowledge init --template c4`
- **THEN** `.reins/knowledge/template.md` declares context, container, component, code, ownership, and inbox layers
- **AND** the layer directories are created
- **AND** a later init keeps the existing template and reports it

### Requirement: Draft nodes with an opted-in model

The system SHALL draft nodes from code, specs, and requirements only when AI drafting is enabled, and SHALL write only proposed nodes.

#### Scenario: Disabled by default

- **WHEN** the user runs `reinss knowledge init --from-code --ai` without `llm.enabled`, a model, or an API key
- **THEN** the command exits `1` with `LLM_DISABLED`
- **AND** no network request is made

#### Scenario: Preview

- **WHEN** AI drafting is enabled and `--write` is absent
- **THEN** the command prints the prompt that would be sent and the prompt size
- **AND** no request is made and no file is written

#### Scenario: Writing drafts

- **WHEN** the user passes `--ai --write`
- **THEN** the prompt contains the planned components and excerpts from `openspec/` and README
- **AND** each returned draft is validated against the planned components and template layers
- **AND** every written node has `status: proposed` and `provenance.kind: agent`
- **AND** a human accepts each node before it becomes accepted

#### Scenario: Model failure

- **WHEN** the model request fails, times out, or returns unusable JSON
- **THEN** the command exits `1` with `LLM_FAILED`
- **AND** no node is written

### Requirement: Configure an AI provider from the desktop

The system SHALL list cloud providers with their key state, discover loopback OpenAI-compatible providers, list their models, save the selection, and keep the rest of the config unchanged.

#### Scenario: Cloud providers

- **WHEN** the user opens Settings
- **THEN** DeepSeek, Gemini, Grok, Claude, and OpenAI are listed with the key environment variable their key comes from
- **AND** a provider whose key is present is marked configured
- **AND** its live model list is requested from `/models`

#### Scenario: Auto-discovery

- **WHEN** the user opens Settings and a local server is listening
- **THEN** the provider and its models are listed with the base URL
- **AND** choosing a provider fills the base URL and model
- **AND** probes time out in under a second each

#### Scenario: Saving

- **WHEN** the user saves AI settings
- **THEN** `.reins/config.json` gains the llm fields and keeps every other key
- **AND** an invalid URL is rejected before writing

#### Scenario: No key for a local endpoint

- **WHEN** the base URL is loopback
- **THEN** AI drafting works without an API key
- **AND** a non-loopback endpoint without its provider key reports `LLM_DISABLED` with the variable name

### Requirement: Initialize knowledge from the desktop

The system SHALL provide an Initialize action in the Studio that applies a template, previews or writes a component plan, and can use the configured model.

#### Scenario: Preview

- **WHEN** the user chooses a template and presses Preview
- **THEN** the template is created if missing and the plan or prompt is shown
- **AND** no node is written

#### Scenario: Writing

- **WHEN** the user presses Initialize
- **THEN** the tree reloads with the new proposed nodes
- **AND** AI drafting writes only proposed nodes

### Requirement: Switch between a tree and a graph

The system SHALL render the knowledge tree in two views and SHALL keep the node detail available in both.

#### Scenario: Folder tree

- **WHEN** the user selects the Tree view
- **THEN** nodes are grouped under their component directory with coverage state

#### Scenario: Graph

- **WHEN** the user selects the Graph view
- **THEN** the graph takes the full content width
- **AND** nodes are grouped into bands by the layers declared in `template.md`, in layer order
- **AND** each band shows `layer-<n>`, its name, purpose, and node and component counts
- **AND** imported and unlayered nodes get their own trailing bands
- **AND** every typed `node` link is an edge from source to target
- **AND** clicking a card opens its detail
- **AND** nodes without links are still drawn

#### Scenario: Switching view

- **WHEN** the user switches to Graph while search results are shown
- **THEN** the search clears and the graph is drawn
- **AND** the selected node stays selected

### Requirement: Render a node with one markdown component

The system SHALL use one node viewer for the tree and the graph, with a view mode, an edit mode, metadata as badges, and decorated markdown.

#### Scenario: View mode

- **WHEN** a node is open in either view
- **THEN** type, status, layer, component, source, updated date, and backlink count render as badges
- **AND** headings, lists, task lists, tables, blockquotes, links, images, inline code, and fenced code blocks render
- **AND** a fenced code block has a copy action

#### Scenario: Edit mode

- **WHEN** the user switches to Edit
- **THEN** title, type, and markdown body are editable
- **AND** Save writes through the node API and reloads the tree
- **AND** Cancel restores the loaded values

#### Scenario: Graph detail

- **WHEN** the Graph view is active and the user clicks a node
- **THEN** the detail opens as a floating panel over the graph
- **AND** the panel can be closed without clearing the graph
- **AND** the graph keeps the full content width while the panel is closed

### Requirement: Test an AI provider

The system SHALL test the configured provider with one small chat request and SHALL report success, latency, model, and available models.

#### Scenario: Working provider

- **WHEN** the user presses Test connection in Settings
- **THEN** one chat request is sent with the current form values
- **AND** success shows the latency and the number of models

#### Scenario: Failing provider

- **WHEN** the endpoint returns an error or times out
- **THEN** the status is failure with the HTTP status or timeout reason
- **AND** no settings are written

### Requirement: Clean the knowledge tree

The system SHALL preview and optionally remove temp files, the disposable index, empty directories, and rejected or deprecated nodes.

#### Scenario: Preview

- **WHEN** the user runs `reinss knowledge clean`
- **THEN** the plan lists each candidate path
- **AND** nothing is deleted

#### Scenario: Write

- **WHEN** the user runs `reinss knowledge clean --write`
- **THEN** only the previewed paths are removed
- **AND** accepted nodes and `inbox/` are kept

#### Scenario: Desktop command

- **WHEN** the user runs Clean knowledge from `Cmd+K`
- **THEN** the preview lists the same paths before anything is deleted
- **AND** the user can include rejected or deprecated nodes with switches
- **AND** the tree and coverage reload after the clean

### Requirement: Remove all knowledge when asked

The system SHALL support removing every knowledge node and guidance file while keeping the template.

#### Scenario: Full clean

- **WHEN** the user runs `reinss knowledge clean --all --write` or enables the desktop switch
- **THEN** every node, `_` guidance file, and index file is removed
- **AND** `template.md`, `inbox/`, and `components/` remain
- **AND** the preview lists each path before deletion

### Requirement: Show AI initialization progress

The system SHALL show the AI initialization steps while it runs and report what each step did.

#### Scenario: Progress

- **WHEN** the user submits AI initialization
- **THEN** the dialog lists reading markdown, finding OpenAPI, planning components, calling the model, validating, and writing
- **AND** the active step shows a spinner and completed steps show a check

#### Scenario: Report

- **WHEN** the run finishes
- **THEN** each step shows the real count or duration, such as markdown files read, prompt size, model latency, drafts kept, and nodes written

### Requirement: Build business knowledge in an agent loop

The system SHALL build business nodes from one seed in a loop, excluding tooling from the outline.

#### Scenario: One round

- **WHEN** the user runs `reinss knowledge agent --write`
- **THEN** the run reads all markdown and any OpenAPI file
- **AND** it writes a seed node, then one proposed node per business idea
- **AND** every node links to the seed with `implements`
- **AND** nodes about ESLint, Prettier, CI, Docker, build, dependencies, lint, or test runners are rejected
- **AND** the result lists step timings, written paths, and skipped paths

#### Scenario: Preview

- **WHEN** `--write` is absent
- **THEN** the outline and seed are shown
- **AND** no file is written

#### Scenario: Repeat

- **WHEN** the command runs again
- **THEN** existing addresses are skipped
- **AND** only new business nodes are written

### Requirement: Discover a local agent proxy

The system SHALL discover a local OpenAI-compatible agent proxy through the same probe as a local model.

#### Scenario: Claude Code proxy

- **WHEN** a proxy listens on `127.0.0.1:8082/v1` and exposes `/v1/models`
- **THEN** Settings lists it as a local provider with its model ids
- **AND** selecting it uses the OpenAI-compatible chat endpoint

#### Scenario: Other proxy

- **WHEN** the proxy listens on another port
- **THEN** the user can enter its Base URL manually
- **AND** Test connection sends one small chat request

### Requirement: Manage knowledge prompts

The system SHALL expose the business agent prompts in Settings and persist edits in the knowledge folder.

#### Scenario: Edit and save

- **WHEN** the user edits the outline or node prompt and saves
- **THEN** both go to `.reins/knowledge/_prompts.json`
- **AND** the next agent round uses them
- **AND** supported placeholders are listed in the form

#### Scenario: Restore defaults

- **WHEN** the user presses Restore defaults
- **THEN** both fields return to the built-in prompts
- **AND** the JSON stores empty values

#### Scenario: Invalid placeholder

- **WHEN** a custom prompt omits `{markdown}`
- **THEN** the prompt is saved as written
- **AND** the agent run has no evidence unless the prompt includes it

### Requirement: Manage custom knowledge templates

The system SHALL list built-in and custom templates and SHALL let a human add or delete custom ones.

#### Scenario: Add a template

- **WHEN** the user saves a custom template in Settings
- **THEN** it is stored under `.reins/knowledge/_templates/<id>.json`
- **AND** its layers are validated
- **AND** the id appears in the Initialize template list

#### Scenario: Built-in protection

- **WHEN** the user tries to save a template with a built-in id
- **THEN** the save fails
- **AND** the built-in definition is unchanged

#### Scenario: Delete a custom template

- **WHEN** the user deletes a custom template
- **THEN** only its stored definition is removed
- **AND** an applied `template.md` is untouched
