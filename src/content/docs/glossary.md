---
title: Digital identity glossary
status: reviewed
level: fundamental
tags:
  - digital-identity
  - oauth
  - oidc
---

This glossary gives short explanations for terms used across Identity Garden.
Each article introduces a concept in context. The glossary is here when you
want to check a term without interrupting the main explanation.

## Actor

A person, application, service, or other entity taking part in an interaction
or attempting to perform an action.

## Access token

A credential a client presents to a resource server when requesting access to
a protected resource. Its format and meaning are defined by the authorization
server and resource server. The client should not depend on its contents.

## Authenticator

Something a claimant controls and uses to authenticate. Examples include a
password, a passkey, a security key, or an application that generates one-time
codes.

## Authorization server

The system that receives authorization requests and issues access tokens after
the required conditions have been met. It may also interact with the user to
authenticate them and ask for consent.

## Authorization code

A short-lived, single-use value that an OAuth client receives through the
authorization response and exchanges at the token endpoint. The code
represents an authorization grant, but is not itself an access token.

## Audience

The intended recipient of a token. An audience claim such as `aud` helps a
recipient decide whether the token was issued for it.

## Claimant

The person or entity claiming a particular identity during authentication.

## Client

An application that requests authorization and uses an access token to access
a protected resource. In OAuth, "client" describes this protocol role rather
than a particular application architecture or device.

## Consent

A user's approval for an application to receive a requested kind of access.
Consent can be part of an authorization flow, but it does not replace the
resource server's authorization decision.

## Confidential client

An OAuth client that can keep its client credentials confidential using an
appropriate execution environment and credential-management process. Being a
confidential client does not determine whose authority the client needs or
which authorization grant fits the use case.

## Digital identity

Information used by a system to represent a person, organization, device,
application, or another entity in a particular context. A digital identity is
not always the same as a person's civil or legal identity.

## CSRF

Cross-site request forgery: an attacker causes a user's browser to send an
unwanted request in a context the target system trusts. OAuth callbacks need
transaction binding. Cookie-authenticated application actions need their own
CSRF defenses.

## Ephemeral port

A short-lived network port selected from the ports currently available on a
device. A native OAuth application can use one for a temporary loopback
callback listener.

## External user agent

A browser or similar user-facing application that is separate from the native
application starting an authorization request. This separation prevents the
native application from directly reading the browser's cookies, credentials,
or page content.

## Identity proofing

The process of collecting and checking evidence to establish that a claimed
real-world identity exists and that the applicant is associated with it.

## Grant type

An OAuth protocol mechanism describing how a client uses an authorization
grant or another accepted input to request tokens from the authorization
server. Grant types are only one part of an OAuth design. Response delivery,
client authentication, token lifecycle, and protocol extensions are separate
decisions.

## Identity provider

A system that authenticates a user and communicates information about the
authentication and identity to another system that trusts it.

## Issuer

The authority that issued a token or authorization response. Protocol
participants compare the issuer with the authority they expected and use keys
and metadata bound to that trusted issuer.

## ID Token

A token defined by OpenID Connect that communicates an authentication result
to the client. Its intended audience is the client, and it should not be used
as a substitute for an access token when calling an API.

## Level of assurance

A way of expressing how much confidence an assurance model provides in a
claimed identity. The exact meaning and requirements depend on the model,
scheme, and context in which the level is used.

## JWT

JSON Web Token: a format for carrying claims, such as an issuer or audience.
A signed JWT protects integrity, not confidentiality: its claims can normally
be read by anyone holding it. Decoding a JWT is not validating it.

## JOSE header

The metadata describing how a token is signed or encrypted, and optionally its
type. JOSE stands for JSON Object Signing and Encryption. A validator checks
this header against its configured rules. The token cannot choose its own
trust policy.

## Loopback address

An IP address that refers to the local device rather than another host on the
network. OAuth native applications can use literal IPv4 `127.0.0.1` or IPv6
`[::1]` loopback addresses for a temporary local redirect listener.

## Native application

An application installed and executed on the user's device, such as a mobile,
desktop, or command-line application. A shared secret distributed with every
copy cannot be kept confidential from its users, so that secret does not make
the application a confidential client. Native applications normally use the
public-client model.

## Opaque token

A token whose value does not reveal meaningful information to the client. The
resource server can validate it directly or ask the authorization server for
the information needed to process it.

## Nonce

A value created for a particular OpenID Connect request and returned inside
the ID Token. The client compares it with the stored value to bind the token
to that request and help detect replay.

## PKCE

Proof Key for Code Exchange, an OAuth mechanism that binds an authorization
code to a fresh secret held by the client instance. The client sends a derived
challenge in the authorization request and proves possession of the original
verifier when redeeming the code. PKCE is usually pronounced "pixie"
("PIK-see"), not as four separate letters.

## Redirect URI

The client location to which the authorization server sends the browser after
processing an authorization request. The authorization server validates it
against the URI registered for that client.

## Refresh token

A credential a client presents to the authorization server's token endpoint to
request new access tokens within previously granted authority. A refresh token
does not start a new user authorization interaction and is not sent to a
resource server.

## Public client

An OAuth client that cannot keep client credentials confidential. Browser
applications and installed native applications are common examples. A shared
secret embedded in code delivered to users cannot be treated as proof of the
client's identity.

## Resource server

The system that hosts protected resources, accepts access tokens, and enforces
authorization when a client requests access.

## Resource owner

The person or entity that can grant access to a protected resource. In the
Identity Garden example, the user controls access to their calendar data and
is therefore the resource owner.

## Scope

A value used in OAuth to express a category or boundary of access requested by
a client. A scope can help limit access, but it is not necessarily the complete
authorization policy.

## Workload

Software that runs and acts as a digital entity, such as a service, background
job, container, or automated agent. A workload may need its own identity and
credentials when communicating with other systems.

## Sources

These definitions are short explanations for readers, not replacements for
the terminology and requirements in each specification.

- **[RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)** and **[RFC 8725: JWT Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725)**<br />
  Define JWT structure and safe validation across different token uses.
- **[RFC 9700: OAuth Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700)** and **[OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)**<br />
  Explain transaction binding and application-level CSRF protection.

- **[RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)**<br />
  Defines OAuth roles, client types, grants, scopes, and token responsibilities.
- **[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)**<br />
  Defines the ID Token, nonce, and the provider's authentication role.
- **[RFC 7636: Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636)**<br />
  Defines the verifier and challenge used to protect an authorization code.
- **[RFC 8252: OAuth 2.0 for Native Apps](https://www.rfc-editor.org/rfc/rfc8252)**<br />
  Explains external user agents, native client authentication, and loopback redirects.
- **[RFC 9068: JWT Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068)**<br />
  Explains issuer, audience, token purpose, and resource-server validation in this profile.
- **[NIST SP 800-63-4: Digital Identity Guidelines](https://pages.nist.gov/800-63-4/sp800-63.html)**<br />
  Provides the identity proofing, authentication, claimant, authenticator,
  and assurance vocabulary used by the introductory identity notes.
