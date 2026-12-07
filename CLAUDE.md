# CLAUDE.md — agent contract for this repo

Map and commands: [AGENTS.md](./AGENTS.md). Rule-authoring doctrine:
[docs/RULE_AUTHORING.md](./docs/RULE_AUTHORING.md). Everything else is a check whose failure
message names the fix.

Domain terms, and the words to avoid, are in [GLOSSARY.md](./GLOSSARY.md); the shared ones are in
[Interlace's](https://github.com/ofri-peretz/interlace/blob/main/GLOSSARY.md). `/grill-with-docs` keeps it current.

- **Dev hits live APIs; prod serves cached JSON.** Broken-in-prod, fine-in-dev is the expected
  failure mode.
