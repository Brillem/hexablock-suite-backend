# AI Usage

This document records how generative AI tools are used in this repository, as required by the course
guidelines (section 7). The team remains responsible for every line of code, whether or not it was
AI-assisted.

## Tools

| Tool | Model / version | Role in the workflow |
|------|-----------------|----------------------|
| Claude Code | Claude Opus 5.5 | API contract design and repository setup |

## Usage log

### 1. Define the API contract and create the repository

- **Date:** 2026-11-30.
- **Tool:** Claude Code (Claude Opus 5.5).
- **Prompt (faithful English paraphrase of successive requests):** Can the backend start before the
  client's application layer exists? Work on the shared contracts: progress, level format and the API.
  Then create the backend repository on my account, invite the same collaborators and leave the
  infrastructure for later.
- **Discussion:** Claude Code noted that the backend depends on the data exchanged with the client, not on
  the client's use cases, so the contracts could be agreed first. It also noted that the client's design
  saved one progress entry per game, while the course brief requires one progress entry per player and
  variant.
- **Team decisions:**
  - The server keeps one record per player and `gameId` and merges each entry from the client, keeping
    the best result.
  - Hexa Sort leaderboards rank by fewest moves; the client adds `moves` to its Sort result.
  - The Hexa Fit score combines moves and time into 10–100 points, and stars come from fixed cuts on
    that score. The user accepted Claude Code's formula as a starting point that can change later.
  - Each Hexa Sort level defines its color palette and may define stacks already on the board.
  - Reading levels is public; progress and leaderboards require a session, as the brief requires for
    those use cases.
- **Delivery:** `docs/openapi.yaml` with authentication, progress, leaderboard and level endpoints, plus
  this README, the license, the pull request template and `.gitignore`.
- **Verification:** The YAML parsed with `js-yaml`, and all 66 internal references resolved. Operation ids
  were unique and every path parameter was declared. Twenty-one valid and invalid examples were checked
  against the schemas with `ajv`, and all gave the expected result. `date-time` formats were not
  validated, and no official OpenAPI validator was run.
- **Open points:** Removing `RunID` from the client is pending the confirmation of the teammate who
  introduced it.
