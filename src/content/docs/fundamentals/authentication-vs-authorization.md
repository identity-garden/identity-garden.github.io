---
title: Authentication versus authorization
status: reviewed
level: fundamental
tags:
  - authentication
  - authorization
  - oauth
  - oidc
---

Imagine that you want to connect your calendar to Identity Garden.

Before that can happen, the system needs to answer two separate questions:

1. Is this really the user associated with this account?
2. Is Identity Garden allowed to read this user's calendar?

The first question is about **authentication**. The second is about
**authorization**.

Both often happen close together, which makes them easy to confuse. The
important thing to remember is that a successful login does not automatically
give an application access to everything.

## Authentication: can you prove it is your account?

When you create an account, the system usually asks you to set up at least one
way to sign in later. You might create a password, register a passkey, or link
an account from a trusted
[identity provider](/glossary/#identity-provider). This associates a way of
authenticating with your new account.

Later, when you sign in, the system asks you to use one of those methods. It
verifies the evidence you provide and decides whether to accept the sign-in
attempt.

In everyday conversation, we often shorten authentication to:

> Who are you?

That is useful and easy to remember, but not completely precise.
Authentication usually establishes control of an account or
[digital identity](/glossary/#digital-identity). It does not necessarily
prove who someone is in the real world.

:::note[Authentication evidence has a context]
Authentication establishes only what the verifier is prepared to conclude from
the evidence it accepts. Control of an account, a verified legal identity, and
an authenticated workload are different claims.
:::

For example, signing in with a social account may prove that you control that
account. A provider that previously performed
[identity proofing](/glossary/#identity-proofing) may provide stronger
evidence about the real person behind it. The application must decide what kind
of evidence and [level of assurance](/glossary/#level-of-assurance) it
needs.

People are not the only ones that authenticate. Applications, services, bots,
AI agents, and other [workloads](/glossary/#workload) may use credentials
designed for machines rather than humans.

More precisely:

> Authentication verifies evidence that a
> [claimant](/glossary/#claimant) controls an
> [authenticator](/glossary/#authenticator) associated with an account or
> digital identity.

## Authorization: is this action allowed?

After authentication, the system still needs to decide what the authenticated
[actor](/glossary/#actor) may do.

Authorization also applies to anonymous visitors: a policy can allow reading
a public page without requiring anyone to sign in first.

For the calendar example, it might ask:

- May Identity Garden read this calendar?
- May it also create or delete events?
- Does the permission apply to every calendar or only one?
- Is the permission still valid?

These decisions may depend on
[scopes](/glossary/#scope), permissions, resource ownership,
relationships, organizational policy, and the context of the request. A role
or a valid token may provide useful information, but neither necessarily gives
the complete answer.

More precisely:

> Authorization determines whether an actor may perform a particular action on
> a resource in the current context.

Authentication provides evidence about the actor. Authorization uses relevant
evidence and policy to decide whether to allow the action.

## How the calendar connection works

1. The user chooses to connect a calendar.
2. Identity Garden redirects the browser to an
   [authorization server](/glossary/#authorization-server).
3. The authorization server authenticates the user, unless an acceptable
   session already exists.
4. The user may be asked to approve the access requested by Identity Garden.
5. Identity Garden receives an authorization code and exchanges it for
   tokens.
6. Identity Garden sends an access token to the Calendar API.
7. The Calendar API validates the token and decides whether this particular
   request is allowed.

Authentication, consent, token issuance, token validation, and API
authorization all appear in the same flow. They remain separate events with
different purposes.

In particular, user [consent](/glossary/#consent) does not replace the
authorization decision made by the Calendar API. The user may approve access,
but the API still protects the resource and enforces its policy.

## Where OAuth and OpenID Connect fit

OAuth 2.0 is an authorization framework. It enables an application to obtain
limited access to a protected resource, often on behalf of a user, without
receiving the user's password.

OAuth does not define how the user logs in. It also does not require an access
token to be a JWT. The token may be an
[opaque value](/glossary/#opaque-token) whose contents are not visible to
the application.

OpenID Connect adds an authentication layer on top of OAuth 2.0. It allows the
application to receive information about the authenticated user and the
authentication event.

The two main tokens have different recipients and purposes:

| Token        | Intended recipient         | Purpose                                                                     |
|--------------|----------------------------|-----------------------------------------------------------------------------|
| ID token     | The client application     | Communicates information about authentication and the authenticated subject |
| Access token | The resource server or API | Represents access granted to a protected resource                           |

:::caution[Send each token to its intended recipient]
An ID token should not be sent to an API as a substitute for an access token.
:::

## Common misconceptions

- **Authentication proves someone's civil identity.** It proves control of an
  authenticator associated with an account or digital identity. The strength
  and meaning of that evidence depend on how the identity was established.
- **A successful login grants access.** Authentication does not, by itself,
  authorize an operation.
- **OAuth is an authentication protocol.** OAuth enables delegated access.
  OpenID Connect provides an interoperable authentication layer.
- **An access token is always a JWT.** OAuth does not mandate its format.
- **A valid token allows every requested operation.** Token validation and
  authorization are separate steps.
- **Authorization is only a role check.** Roles may be one input among scopes,
  permissions, relationships, resource ownership, context, and policy.
- **Consent is the authorization decision.** Consent records an approval. The
  resource server still enforces access.

## Sources

- **[RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)**<br />
  Defines OAuth roles, authorization grants, access tokens, and delegated
  access to protected resources.
- **[RFC 9068: JWT Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068)**<br />
  Provides the standards profile behind the JWT access-token examples and
  their intended resource-server audience.
- **[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)**<br />
  Defines the authentication layer, ID Token, and information communicated to
  the client about the authenticated subject.
- **[NIST SP 800-63-4: Digital Identity Guidelines](https://pages.nist.gov/800-63-4/)**<br />
  Supplies the terminology for authenticators, claimants, identity proofing,
  and assurance levels.
