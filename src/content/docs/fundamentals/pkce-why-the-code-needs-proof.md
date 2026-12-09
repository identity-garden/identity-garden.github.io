---
title: "PKCE: Why the Authorization Code Needs Proof"
status: reviewed
level: fundamental
tags:
  - oauth
  - authorization-code
  - pkce
  - security
---

Imagine that Identity Garden has just received an authorization code through
the browser.

The [authorization code](/glossary/#authorization-code) is valid,
short-lived, and intended for Identity Garden. But what if
another application or process sees it first?

Without an additional proof, whoever possesses the code may be able to race
the real client to the token endpoint. [Proof Key for Code Exchange
(PKCE)](/glossary/#pkce)
changes that. Before the code exists, the client commits to a secret value. To
redeem the code later, it must reveal the matching proof.

## The attack before the mechanism

We can start with a public client that cannot keep a shared client secret. A
native application opens the system browser and asks for an authorization code. The
authorization server later redirects to the application.

Another application on the device manages to receive or intercept the callback
first:

```text
authorization server
  -> browser
  -> authorization code
  -> malicious application
```

If the token endpoint asks only for the code and public client identifier, the
malicious application can try:

```text
grant_type=authorization_code
code=stolen-code
client_id=legitimate-public-client
redirect_uri=registered-callback
```

The client identifier and redirect URI are not secrets. If the attacker wins
the race, it receives tokens while the legitimate application is left with a
code that has already been used.

## Commit now, prove later

PKCE adds two values with different exposure:

```text
code_verifier  -> secret held by this client instance
code_challenge -> derived value safe to send in the Authorization Request
```

Before opening the browser, Identity Garden creates a fresh verifier for this
transaction. RFC 7636 defines it as a high-entropy string using unreserved URI
characters, with a length between 43 and 128 characters.
The verifier comes from a cryptographically secure random generator. For
example, 32 random bytes encoded as base64url without padding produce a
suitable 43-character verifier.

For the `S256` method, the client calculates:

```text
code_challenge = BASE64URL-ENCODE(SHA256(ASCII(code_verifier)))
```

Base64url encoding here omits `=` padding. It makes the digest safe to carry
in a URL. It does not add
secrecy. SHA-256 is the one-way transformation that prevents someone who sees
the challenge from recovering a sufficiently random verifier by practical
guessing.

The Authorization Request contains:

```text
code_challenge=...
code_challenge_method=S256
```

It does not contain the verifier.

## The authorization server binds the challenge to the code

When the authorization server issues the code, it associates the code with:

```text
code_challenge
code_challenge_method
client and redirect context
authorization grant
```

The association can live in server-side storage or in a protected
self-contained representation. The code's internal format is an
implementation choice. The required security relationship is not.

The code returns through the browser as usual. Seeing the code still does not
reveal the verifier.

## The token endpoint checks the proof

Identity Garden redeems the code and includes:

```text
code=...
code_verifier=...
```

The token endpoint retrieves the method and challenge associated with the
code. For `S256`, it calculates:

```text
BASE64URL-ENCODE(SHA256(ASCII(received_code_verifier)))
```

It compares the result with the stored challenge. Tokens are issued only when
the values match and the remaining code checks succeed.

The malicious application may possess the code, but it does not possess the
verifier:

```text
stolen code + wrong or missing verifier -> rejected
```

## The same interception with PKCE

```mermaid
sequenceDiagram
    participant Client as Legitimate Client
    participant Browser
    participant AS as Authorization Server
    participant Attacker as Intercepting App

    Client->>Client: Create verifier and S256 challenge
    Client-->>Browser: Open Authorization Request + challenge
    Browser->>AS: Authorization Request + challenge
    AS-->>Browser: Redirect with authorization code
    Browser-->>Attacker: Attacker obtains a copy of the code
    Browser-->>Client: Client receives the code
    Attacker->>AS: Code + missing/wrong verifier
    AS-->>Attacker: Reject token request
    Client->>AS: Code + correct verifier
    AS-->>Client: Tokens
```

PKCE does not prevent someone from seeing or disrupting the code. It prevents
the code from being useful at the token endpoint without the corresponding
verifier. If an attacker completely captures the callback instead of copying
it, the legitimate client may still fail to finish the flow. PKCE protects the
tokens in that case. It does not guarantee availability.

## Why `S256`, not `plain`

RFC 7636 defines both `plain` and `S256`. With `plain`:

```text
code_challenge = code_verifier
```

Anyone able to observe the Authorization Request learns the verifier. That
removes protection against an attacker who can observe both the request and
the later code.

Current security guidance says clients should use a challenge method that does
not expose the verifier in the Authorization Request. `S256` is the method used
for that property. Although RFC 7636 still defines `plain`, a modern
implementation should use `S256`. A client capable of `S256` must use it and
must not retry with `plain` after an `S256` failure (RFC 7636 §§4.2 and 7.2).

## Sending PKCE is not enough

An authorization server can accidentally make PKCE optional in practice:

```text
Authorization Request contains a challenge
Token Request omits the verifier
Token Endpoint issues tokens anyway
```

This is equivalent to having no PKCE protection. If a challenge was present,
the token endpoint must enforce the verifier check.

A related downgrade mistake occurs when the server accepts a token request
with a verifier even though the original Authorization Request did not contain
a challenge. RFC 9700 requires the server to reject that token request. It
must retain whether PKCE was used for the transaction.

## Code interception and code injection

PKCE was designed around authorization-code interception for public native
clients. Modern guidance applies it more broadly because it also binds a code
to the client transaction that created the challenge.

This helps when an attacker tries to inject a code from a different
transaction. Identity Garden sends the verifier stored for its own
transaction. The injected code is associated with a different challenge, so
the comparison fails.

PKCE therefore complements client authentication. A confidential client can
prove its registered client identity and still benefit from proving that a
particular code belongs to a particular transaction.

## What PKCE does not protect

PKCE is a focused control, not a security wrapper for the entire flow.

It does not protect against:

- theft of both the code and verifier
- malicious JavaScript that steals tokens after they are issued
- an authorization server accepting an unsafe redirect URI
- a client sending the code and verifier to the wrong token endpoint
- phishing or a user approving a misleading request
- an [access token](/glossary/#access-token) being accepted by the wrong
  [Resource Server](/glossary/#resource-server)
- insecure token storage, logging, or later replay.

It also does not authenticate the user. User authentication and the
authorization decision happen at a different boundary.

## A useful mental model

```text
Authorization Request:
  commit to a verifier without revealing it

Authorization Response:
  receive a code bound to that commitment

Token Request:
  reveal the verifier and prove the binding
```

Or more briefly:

> The authorization code says which grant is being redeemed. The PKCE
> verifier proves that the redeemer belongs to the client transaction that
> requested that code.

## The rule to remember

:::tip[Practical default]
For a modern OAuth implementation, use:

```text
Authorization Code Flow -> PKCE -> S256
```
:::

This default works for public and confidential clients. Client authentication
and PKCE answer different questions. Client authentication identifies the
registered client. PKCE connects the code exchange to the transaction that
started the flow.

The standards use slightly different requirement levels depending on the
client and the part of the protocol:

- RFC 9700 says that public clients **MUST** use PKCE
- RFC 9700 **RECOMMENDS** PKCE for confidential clients
- RFC 8252 requires authorization servers to support PKCE for public native
  clients
- RFC 7636 requires the authorization server to enforce the verifier check
  when a challenge was sent
- RFC 9700 says that clients using PKCE **SHOULD** choose a method that does
  not reveal the verifier in the Authorization Request. Currently, that
  method is `S256`.

With `plain`, `code_challenge` is simply equal to `code_verifier`. The
Authorization Request therefore reveals the verifier. Its presence in RFC
7636 is not permission to downgrade after an `S256` error.

The distinction matters when reading a standard. For an implementation
decision, the memorable rule remains the same: use PKCE with `S256` whenever
you use Authorization Code Flow.

For the complete message sequence, return to
[Authorization Code with PKCE: Follow the Flow](/fundamentals/authorization-code-with-pkce/).
For the surrounding controls, continue with the
[Authorization Code Flow threat model](/fundamentals/authorization-code-flow-threat-model/).

## Sources

- **[RFC 7636: Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636)**<br />
  Defines the authorization-code interception problem and the verifier,
  challenge, and transformation that make up PKCE.
- **[RFC 9700: OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700)**<br />
  Supplies the current recommendation to use PKCE and the security guidance
  around downgrade and authorization-code injection attacks.
- **[RFC 8252: OAuth 2.0 for Native Apps](https://www.rfc-editor.org/rfc/rfc8252)**<br />
  Provides the native-application context in which PKCE became a required
  protection for public clients.
