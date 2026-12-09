# Identity Garden

Source for the Identity Garden knowledge site.

Identity Garden is a durable record of practical digital identity knowledge.
It helps people start with one concept, follow a complete protocol flow when
they need the wider picture, and connect both to working evidence.

## What you will find here

- focused concepts for digital identity, OAuth, and OpenID Connect;
- complete protocol flows that connect the participants and messages;
- security boundaries, common mistakes, and primary sources;
- links to matching labs and implementation investigations where available.

## Current structure

```text
Concepts
  ├── Authentication versus authorization
  ├── ID Token vs Access Token
  ├── Why the authorization code needs proof
  └── Native application loopback redirects

Flows
  ├── Choose the right OAuth 2.0 mechanism
  ├── Authorization Code with PKCE
  └── Threats, checks, and common mistakes
```

Labs and investigations appear when there is useful material to link. Every
published page is written for the reader and reviewed for scope, sources,
terminology, security boundaries, and privacy.

Site content lives in [`src/content/docs`](src/content/docs).

Run `pnpm install`, then `pnpm dev` for local writing and navigation. Use
`pnpm build` to verify the production site.

## License

Identity Garden uses separate licenses for its content and its software:

- Original written content and diagrams in [`src/content/docs`](src/content/docs)
  are licensed under [CC BY 4.0](LICENSE-CONTENT.md), unless otherwise noted.
- Source code, components, styles, configuration, and workflows are licensed
  under the [Apache License 2.0](LICENSE).

Quotations, referenced standards, trademarks, third-party assets, and other
externally sourced material retain their respective rights and license terms.
