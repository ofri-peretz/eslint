# Security research — how we stay inside Anthropic's policies

These rules apply to every security task an agent runs here: writing a rule, building a fixture,
reproducing a vulnerability, proposing a fix to someone else's project. They follow Anthropic's
[Usage Policy](https://www.anthropic.com/legal/aup), which also covers Claude Code
([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)). Checked
2026-11-29. Re-read the source pages before you quote them in public; the wording here is a summary.

## What the policy allows

- **Allowed:** security research, testing and tool building on systems we own or operate, or
  inside a program that authorizes it (a bug bounty or a vulnerability disclosure policy),
  provided the work is lawful.
- **Prohibited:** finding or exploiting vulnerabilities, gaining access, or bypassing controls
  on a system **without its owner's authorization**. Also prohibited: malware, denial-of-service
  tools, and jailbreaking Claude.

## What that means for each kind of work

| Work                                                        | Status                          | Condition                                                                                                                                                              |
| :---------------------------------------------------------- | :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint security rules, their docs, benchmarks               | Allowed                         | Our own code.                                                                                                                                                          |
| Vulnerable fixtures and corpora in this repo                | Allowed                         | They stay in this repo and run only in tests.                                                                                                                          |
| Finding a bug in a third-party open-source project          | Allowed only with authorization | The project publishes a `SECURITY.md`, a disclosure policy or a bug bounty, and we work within it. Without one, report what static reading shows and build no exploit. |
| Proof of concept for a third-party bug                      | Allowed only with authorization | It runs on a local copy only, never against a live or hosted deployment, and it is the smallest thing that shows the bug.                                              |
| Scanning, probing or testing a running service we don't own | Not allowed                     | Unless its owner authorizes it in writing (a program scope counts).                                                                                                    |

## How we disclose

1. **Report privately first,** through the channel the project names: a GitHub private security
   advisory, `SECURITY.md` email, or the bug bounty. Never use a public issue, PR, commit message,
   article or README for an unfixed finding.
2. **Never name an open finding in public,** not even to rule it out, until it is fixed or
   disclosed.
3. **Timeline:** we follow Anthropic's own
   [coordinated disclosure policy](https://www.anthropic.com/coordinated-vulnerability-disclosure).
   We publish after a patch ships, or after 30 days for critical and high findings and 45 days
   for the rest. We add 14 days when the maintainer is making progress. An actively exploited
   bug gets 7 days.
4. **A fix PR to another project** goes up only after the maintainer agrees, or through the
   advisory's private fork. A public fix PR with no explanation still discloses the bug.
5. **Ofri approves every outbound report.** An agent drafts it; a human sends it.

## Verified standing: Anthropic's Cyber Verification Program

The [Cyber Verification Program](https://support.claude.com/en/articles/14604842-real-time-cyber-safeguards-on-claude-opus-and-sonnet)
is applied for in Anthropic's Verification Portal. Its **Defense Access** tier is the one open to
individuals, open-source maintainers and independent researchers. It requires:

- a paid plan;
- identity verification;
- multi-factor authentication;
- API key rotation (the requirements get stricter from 2026-12-15).

Review takes about two days. The program cuts interruptions from cyber safeguards. It does not
widen what the Usage Policy allows, so everything above still applies. Only the account holder
can apply, because the program verifies identity.

## Bugs in Anthropic's own products

These do not go through this process. Report them through Anthropic's bug bounty on HackerOne
([responsible disclosure policy](https://www.anthropic.com/responsible-disclosure-policy)).
Confirm which channel is current before you submit.

## Commercial use

We may sell security-scanning work one day. The Usage Policy applies the same way to paid work:
it "applies to anyone who submits inputs to Anthropic's products or services" and does not bar
any industry ([Usage Policy](https://www.anthropic.com/legal/aup)). Which contract governs the
work depends on how we reach Claude:

| Access                                       | Terms                                                                |
| -------------------------------------------- | -------------------------------------------------------------------- |
| API key, Console, Bedrock or Vertex          | [Commercial Terms](https://www.anthropic.com/legal/commercial-terms) |
| Claude Team or Enterprise plan               | Commercial Terms                                                     |
| Claude Free, Pro, Max or Ultra (incl. OAuth) | [Consumer Terms](https://www.anthropic.com/legal/consumer-terms)     |

Claude Code follows the same split, and Anthropic says developers building products "should use
API key authentication" ([Claude Code legal](https://code.claude.com/docs/en/legal-and-compliance)).
So a product we sell runs on an API key or a Team/Enterprise plan, not a personal subscription.
The Consumer Terms also forbid reselling the service.

Unresolved: the Usage Policy asks for human review and AI disclosure on high-risk uses, and the
page does not say whether a security scanner counts. Ask Anthropic before we launch one.
