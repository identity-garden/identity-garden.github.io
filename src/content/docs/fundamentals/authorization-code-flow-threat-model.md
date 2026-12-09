---
title: "Authorization Code Flow: Threats, Checks, and Common Mistakes"
status: reviewed
level: fundamental
tags:
  - oauth
  - oidc
  - authorization-code
  - pkce
  - security
---

Authorization Code Flow contains several values that can look like variations
of the same idea: `state`, [`nonce`](/glossary/#nonce), an
[authorization code](/glossary/#authorization-code), a
[PKCE](/glossary/#pkce) challenge, and a verifier.

They are not interchangeable. Each control answers a different security
question, and each participant validates only the part for which it is
responsible.

This article uses the Identity Garden app and Calendar API example from
[Authorization Code with PKCE: Follow the Flow](/fundamentals/authorization-code-with-pkce/).
The previous article showed the complete sequence. Now we will use the same
sequence to see what can go wrong and which component should stop each
problem.

## Start with the question, not the parameter

The main controls can be remembered as questions:

```text
state
  -> Does this authorization response belong to the request
     Identity Garden started in this browser?

nonce
  -> Does this ID Token belong to the OpenID Connect request
     Identity Garden started?

PKCE
  -> Does the client redeeming the code know the verifier created
     for this authorization request?

redirect_uri
  -> Where is the authorization server allowed to deliver the response?

iss in the authorization response
  -> Which authorization server sent this response?

typ and aud in a token
  -> What kind of token is this, and is it intended for this recipient?
```

`state`, `nonce`, and the PKCE verifier are created when Identity Garden starts
the same overall flow. The difference is not when they are created, but what
Identity Garden or the authorization server checks later:

```text
state
  -> Identity Garden compares the authorization response with saved state

nonce
  -> Identity Garden compares the ID Token claim with saved nonce

code_verifier
  -> the authorization server compares its derived challenge with
     the challenge saved for the code
```

Passing one check does not imply that the others will pass.

This example deliberately uses several layers. It is not a claim that every
code flow must send all three values: `nonce` is optional in OIDC Code Flow,
but must be validated when sent. RFC 9700 permits correctly bound PKCE to
provide [cross-site request forgery (CSRF)](/glossary/#csrf) protection when
the client has ensured server support. This walkthrough keeps `state` because
it makes the transaction binding visible. Removing it is safe only when the
conditions for another control are met.

## Mistake 1: constant or reused `state`

Suppose Identity Garden uses:

```text
state=identity-garden-login
```

for every user and transaction. The [client](/glossary/#client) can compare
the returned string, but the comparison proves nothing about a particular
browser session.

To help prevent a callback from being attached to the wrong browser session,
`state` must be unpredictable, unique to the transaction, and connected to the
browser that started it. It should expire and become invalid after use.

`state` can also carry application context. Encoding a JSON object with
base64url does not stop someone from reading or changing it. If its contents
affect security, Identity Garden must detect any modification. A simple design
is to keep the data on the backend and send only a random reference through
the browser. A self-contained value needs appropriate integrity protection and
must still be connected to the browser session.

The PKCE verifier, tokens, client credentials, and personal data do not belong
in `state`. A token endpoint is not trusted just because its address was
returned inside `state` or another callback parameter. It comes from trusted
configuration connected to the expected issuer.

## Mistake 2: treating `nonce` as another `state`

`nonce` travels in the OpenID Connect Authentication Request. The issuer places
the same value in the ID Token, and Identity Garden compares it with the value
stored for the transaction.

This binds the ID Token to the authentication request and helps detect replay.
It does not validate the callback before the code exchange, protect an access
token from malicious JavaScript, or decide whether Calendar API should accept
a request.

The important distinction is where the values return:

```text
state -> authorization response
nonce -> ID Token
```

## Mistake 3: adding PKCE but not enforcing it

Sending a challenge does not create protection unless the token endpoint
requires the matching verifier. The authorization server must bind the PKCE
method and challenge to the code and reject a missing or incorrect verifier.

PKCE protects a focused boundary. It does not compensate for a leaked verifier
or every other mistake in the flow. See
[PKCE: Why the Authorization Code Needs Proof](/fundamentals/pkce-why-the-code-needs-proof/)
for the interception and injection scenarios.

## Mistake 4: loose redirect-URI matching

Imagine that the authorization server checks:

```text
redirect_uri starts with "https://identity-garden.example"
```

It might then accept:

```text
https://identity-garden.example.attacker.example/callback
```

The host is `identity-garden.example.attacker.example`, which belongs under
`attacker.example`. It is not an Identity Garden subdomain.

For a public client, an attacker can construct an Authorization Request using
the real `client_id`, the attacker's redirect URI, and the attacker's own PKCE
challenge. The user sees the real authorization server and may see the real
client name, but the code is delivered to the attacker. PKCE does not help
because the attacker knows the verifier for the transaction they created.

Authorization servers must use exact registered redirect-URI matching. A narrow
exception defined for a particular client type, such as a changing port in a
native loopback redirect, does not justify general prefixes or wildcards. The
separate [loopback redirect guide](/fundamentals/native-app-loopback-redirect-uris/)
explains why that exception exists and how narrowly it should be implemented.

## Mistake 5: confusing two authorization servers

Identity Garden can support more than one authorization server. A valid
`state` tells it which browser transaction returned, but the transaction must
also retain which issuer was expected.

Imagine that the code came from the trusted authorization server, but Identity
Garden sends it to a malicious authorization server's token endpoint. The
token request reveals both the code and the PKCE verifier. The malicious server
can then try to redeem them at the trusted authorization server.

This confusion between authorization servers is called an *Authorization
Server mix-up attack*.

Validating the ID Token later can be too late: the code and verifier have
already gone to the wrong endpoint.

Identity Garden checks the authorization-response `iss` parameter against the
expected [issuer](/glossary/#issuer) before the Token Request. Another design
can use distinct [redirect URIs](/glossary/#redirect-uri) to identify the
authorization server. In either case, token endpoint metadata
comes from configuration or discovery already bound to the trusted issuer, not
from an arbitrary callback value.

## Mistake 6: checking only an ID Token signature

A valid signature proves that the token content has not changed since it was
signed with the corresponding key. It does not prove that Identity Garden is
the audience or that the token belongs to the current transaction.

Identity Garden follows the OpenID Connect validation rules. These include the
expected issuer and audience, the signature and allowed algorithm, the token's
lifetime, and `nonce` when one was sent. Some requests require additional
checks, but the important rule is simple: validation does not stop when the
signature succeeds.

## Mistake 7: accepting an ID Token at Calendar API

An ID Token and a JWT access token can be signed by the same issuer and key.
Both can contain `iss`, `sub`, `aud`, and `exp`. That does not make them
interchangeable.

RFC 9068 defines a set of rules for JWT access tokens. When Calendar API uses
this [access-token](/glossary/#access-token) profile, it expects
the [JOSE header](/glossary/#jose-header) `typ` to be `at+jwt` or `application/at+jwt`, validates the
required claims and checks, and requires an
[audience](/glossary/#audience) identifying Calendar API.

The presence of `sub` or `scope` does not turn another JWT into an access
token. Calendar API identifies the token type using the rules it expects, not
by guessing from one familiar claim.

## Mistake 8: accepting a token for another API

Suppose Contacts API and Calendar API trust the same issuer. A token can have a
valid signature, current lifetime, and correct issuer while containing:

```text
aud=contacts-api
```

Calendar API must reject it. The client should send tokens to their intended
recipients, but a malicious client can send anything. Audience validation is a
[Resource Server](/glossary/#resource-server) security boundary.

[`Scope`](/glossary/#scope) names are interpreted only after the token has
been accepted for the correct audience. Two APIs can both define `data.read`,
but that does not let a token for one API authorize the other. More descriptive
names such as `calendar.read` reduce ambiguity but do not replace `aud`.

## Mistake 9: treating scope as the final decision

After validating the credential, Calendar API evaluates the requested
operation:

```text
token type and cryptographic validity
  -> expected issuer and audience
  -> current lifetime
  -> scope or authorization claims
  -> relationship to the calendar and resource-level policy
```

A valid token with `calendar.read` can still be denied because the event
belongs to another calendar, access was revoked, a tenant boundary applies, or
another current policy is not satisfied.

Revocation takes effect here only if the API has current information about it.
Checking a JWT locally does not itself discover a logout or policy change.

Scope expresses a category or boundary of delegated access. Calendar API makes
the final decision for the particular resource, action, and context.

## Mistake 10: logging the credentials

Useful debugging can quietly copy credentials into systems with broad access
and long retention. Applications and infrastructure keep these values out of
logs:

- callback URLs containing authorization codes and `state`
- token request bodies containing codes, verifiers, or refresh tokens
- token response bodies
- Bearer `Authorization` headers
- session cookies
- complete JWTs.

Logging only `header.payload` from a signed JWT removes the signature needed to
reuse the complete token, but it still exposes the claims. JWT payloads are
encoded, not necessarily encrypted. An internal request identifier and a small
allowlist of safe diagnostic fields are enough for most logs. The complete
token stays out.

TLS protects Bearer headers from passive observers on the network. It does not
prevent a browser, proxy, load balancer, server, extension, injected script, or
logging system from observing a request where TLS terminates or the token is
used.

## The malicious-JavaScript boundary

In a browser-based client, malicious JavaScript running as part of the
application can read web storage, interfere with token processing, send
requests, and read responses available to the application. Keeping a token
only in memory means it disappears sooner, but malicious code running at that
moment may still reach it or use it.

A backend-for-frontend can keep OAuth tokens out of JavaScript and use an
`HttpOnly` application-session cookie. This makes direct token and cookie
theft harder. Malicious application JavaScript may still use the active
session to send requests and steal the data returned to the browser.

The cookie uses `Secure`, an appropriate `SameSite` policy, and a narrow scope.
Cookie-authenticated operations also need protection against
cross-site request forgery (CSRF), where another site causes the browser to
send an unwanted request using its session. `HttpOnly` alone does not prevent
that. This is why the application also uses the framework's CSRF defenses.
`SameSite` adds another layer, but it does not replace those defenses in every
case.

Browser code execution and the protections around it deserve a separate
explanation. This article only marks that security boundary. It does not try
to solve browser security in one section.

## One table for the whole flow

| Threat or question | Control | Validator | What it establishes | What it does not establish |
| --- | --- | --- | --- | --- |
| Callback from another transaction | `state` connected to the starting browser | Identity Garden | Callback corresponds to an active client transaction | Response issuer, code validity, or token safety |
| Replayed or substituted ID Token | OIDC `nonce` | Identity Garden | ID Token is bound to the Authentication Request | Access-token or API authorization |
| Intercepted or injected code | PKCE | Authorization server | Client presents the verifier connected to this code | Safety after verifier or token theft |
| Code delivered to an attacker URI | Exact redirect-URI validation | Authorization server | Response goes to a registered client URI | Leakage from the legitimate callback |
| Response confused between authorization servers | Response `iss` or distinct callback | Identity Garden | Response matches the expected issuer context | Code or token validity by itself |
| Modified or forged JWT | Signature, allowed algorithm, trusted key | Token recipient | JWT was signed with a trusted key and has not been changed | Correct type, audience, claims, or authorization decision |
| ID Token used as access token | Expected token rules and `typ` | Calendar API | Token follows the required access-token rules | Permission for the requested resource by itself |
| Access token intended for another API | `aud` | Calendar API | Calendar API is an intended token recipient | Sufficient scope or resource-level access |
| Expired or not-yet-valid token | Required `exp` in ID Tokens and RFC 9068. `nbf` if present | Token recipient | Token is inside its accepted time window | Revocation, audience, or authorization policy |
| Operation outside the delegated category | `scope` | Calendar API | Grant covers the category of operation | Access to every resource in that category |
| Request violates current resource policy | Domain authorization policy | Calendar API | This request is allowed in its current context | Future or unrelated requests |

## A safer way to reason

Instead of asking only whether a token or response is "valid," ask a sequence
of narrower questions:

```text
Which transaction is this?
Which authorization server responded?
Was this redirect destination allowed?
Who can redeem this code?
What kind of token is this?
Who issued it?
Was it issued for me?
Is it current?
What delegated access does it carry?
Should this particular operation be allowed now?
```

The flow is secure only when the participants answer their own questions and
do not assume another control answered them already.

## Sources

- **[OWASP: Cross-Site Request Forgery Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)**<br />
  Explains application-session CSRF defenses and the limits of cookie attributes.

- **[RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)**<br />
  Defines the core roles, messages, redirect URI, `state`, authorization code,
  access token, and scope boundaries evaluated in the threat model.
- **[RFC 6750: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)**<br />
  Defines Bearer-token presentation and the risks of exposing a credential
  that can be used by whoever possesses it.
- **[RFC 7636: Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636)**<br />
  Defines the PKCE control used to analyze intercepted, injected, missing, and
  incorrectly verified authorization codes.
- **[RFC 9068: JWT Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068)**<br />
  Supplies the JWT access-token type, claims, and resource-server validation
  rules used in the token-confusion examples.
- **[RFC 9207: Authorization Server Issuer Identification](https://www.rfc-editor.org/rfc/rfc9207)**<br />
  Defines the authorization-response `iss` parameter used to prevent
  authorization-server mix-up.
- **[RFC 9700: OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700)**<br />
  Collects the current OAuth threat model and security recommendations behind
  the article's controls and common-mistake guidance.
- **[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)**<br />
  Defines `nonce`, ID Token validation, and the OpenID Connect boundaries
  considered alongside the OAuth controls.
