# Security policy

## Supported versions

Only the latest release and the current `main` branch receive security fixes.

| Version | Supported |
| ------- | --------- |
| 1.x     | yes       |

## Reporting a vulnerability

Please do not open a public issue. Report privately through GitHub:
[Report a vulnerability](https://github.com/orifjanoov09-oss/linux-praktikum/security/advisories/new)
(repository **Security** tab, **Report a vulnerability**).

Include what you found, how to reproduce it and what you think the impact is.
You will get a reply within a few days. Once a fix is released, the advisory is published and you are credited if you wish.

## Scope

The terminal is an emulator that runs entirely in the browser on a virtual filesystem; it does not execute anything on the visitor's machine or on a server.
Relevant reports include script injection through lesson content, problems in the authentication and progress-sync code,
and misconfigured row-level security in `supabase/migrations/`.

The Supabase publishable key in the built site is public by design; access to data is enforced by row-level security.
