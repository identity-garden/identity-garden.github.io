---
title: "ID Token vs Access Token: Same Flow, Different Jobs"
status: reviewed
level: fundamental
tags:
  - oauth
  - oidc
  - authentication
  - authorization
  - access-token
  - id-token
---

There is a difference between an [ID Token](/glossary/#id-token) and an
[access token](/glossary/#access-token). They may arrive in the same response,
but they are meant for different parts of the system.

The ID Token is meant for Identity Garden, which is the app or client. It tells
the app about the user's authentication. The access token is meant for the
Calendar API. The app sends it when requesting calendar data.

## One flow, two recipients

OAuth 2.0 and OpenID Connect (OIDC) are often used together. OIDC adds an
authentication layer to OAuth. This is why one flow can return information
about the user's authentication and a credential for calling an API.

| Token        | Intended recipient | Primary purpose                                   |
|--------------|--------------------|---------------------------------------------------|
| ID Token     | Identity Garden    | Communicate the user's authentication result      |
| Access token | Calendar API       | Act as a credential when requesting calendar data |

The intended recipient matters. A valid signature and expiration time are not
enough. The component receiving the token also checks that the token was meant
for it.

## The ID Token is for the client

OpenID Connect defines the ID Token as a [JSON Web Token (JWT)](/glossary/#jwt).
It contains claims. These are pieces of information from the OpenID Provider
about the user's authentication. For example:

- `iss`, identifying the issuer
- `sub`, identifying the authenticated subject at that issuer
- `aud`, identifying the [client](/glossary/#client) for which the ID Token
  was issued
- `exp`, limiting how long the token is valid
- `nonce`, when one was sent in the authentication request

Identity Garden validates the ID Token before using the authentication result.
An OIDC library normally performs this work. It is configured for the expected
issuer and client, trusted keys, and allowed algorithms. It also checks the
audience, expiration, and other required claims.

An ID Token may contain a `nonce` claim. If Identity Garden sent a nonce in the
request, the token must contain the same value. The app checks it to connect
the ID Token to the request it started. Some requests need additional checks,
such as `auth_time`, `acr`, or an extension-specific `azp` check. The complete
rules are described in [OIDC Core §3.1.3.7](https://openid.net/specs/openid-connect-core-1_0.html#IDTokenValidation).

After validation, the app can use the authentication result to establish a
user session. This does not mean that the ID Token itself needs to become the
session identifier. The session has its own lifetime and logout rules. An ID
Token's expiry does not automatically end it.

The app can identify the account by the validated pair `iss` and `sub`. An
email address alone is not a stable account identifier.

The ID Token is not a credential for calling an API. Its audience is the
client, not the Calendar API. It communicates an authentication result. It
does not represent permission to read or change calendar data.

## The access token is for the API

The access token is an OAuth credential. Identity Garden presents it when
calling the protected resource:

```http
GET /events
Authorization: Bearer <access-token>
```

The Calendar API checks the access token according to rules shared with its
[authorization server](/glossary/#authorization-server). The token may be
a structured token such as a JWT, but it can also be an
[opaque value](/glossary/#opaque-token) whose contents are not visible to
Identity Garden.

The API then decides whether the particular request is allowed. That decision
can depend on the token's granted access as well as resource ownership,
relationships, policy, and the current context.

## Three places that can mention a token type

It is easy to confuse three different values when the authorization server
returns JWTs.

First, the token endpoint response contains `token_type`:

```json
{
  "access_token": "...",
  "token_type": "Bearer"
}
```

This says how the client presents the access token. Here, `Bearer` means that
whoever possesses the token can use it as a Bearer credential. It does not say
that the token is an ID Token or describe its JWT structure.

Second, a JWT has a [JOSE header](/glossary/#jose-header). A generic header can
contain `"typ": "JWT"`. This only says that the object is a JWT. An ID Token
and a JWT access token can both have this value, so it does not distinguish
their jobs.

RFC 9068 defines a more specific profile for JWT access tokens. A token that
follows this profile normally uses `"typ": "at+jwt"` in its JOSE header.
`"application/at+jwt"` is also valid, so validators must accept both. The
resource server checks this value together with the signature, issuer,
audience, lifetime, and required claims.

Not every JWT access token follows RFC 9068. For example, Keycloak 26.2
introduced an option for this header. It was disabled by default in that
release. Enabling the option changes the header, but it does not prove that
every RFC 9068 rule is followed.

Finally, a provider can place its own claim named `typ` inside the JWT payload.
Keycloak commonly uses values such as `Bearer` for an access token and `ID` for
an ID Token. These are Keycloak conventions. They are different from the JOSE
header and from the OAuth `token_type` response parameter. An application can
use them only when they are part of its explicit contract with Keycloak.

The reliable distinction therefore comes from the complete contract and the
correct validator, not from decoding a token and guessing from one field.

## Why the API must not accept an ID Token

Suppose Identity Garden accidentally sends its ID Token to the Calendar API.
The token may have a valid signature and a current expiry time. That is still
not enough.

The token was issued for Identity Garden. It does not represent access to the
Calendar API. If the API accepts it, the API treats evidence that the user
authenticated as though it were permission to access the calendar.

This is why the API requires an access token intended for that API.

## Why the client should not inspect the access token

Identity Garden receives the access token so that it can carry the token to
the [resource server](/glossary/#resource-server). That does not make the
token's contents an interface for Identity Garden to use.

Even when the access token is a JWT that Identity Garden can decode, the
application should not make its behavior depend on the claims inside it. The
authorization server could later change those claims or start issuing opaque
tokens instead.

If Identity Garden needs to know which scope was granted, it can use the
`scope` value returned in the token response. OAuth allows this value to be
missing when the granted scope is the same as the requested scope. In that
case, the app uses the requested scope.

The app can use this information to avoid showing a feature that cannot work.
This only improves the user experience. The Calendar API still checks
authorization for every request.

## A valid access token is not the final decision

First, the API checks whether it can accept the token as a credential. It must
still decide whether this particular request should be allowed.

For example, an access token may be valid and include `calendar.read`, while a
request is still denied because:

- the event belongs to a different calendar
- access to the calendar has been revoked
- the event has a restricted classification
- another resource-level policy is not satisfied.

The API must learn about a revocation to enforce it. A locally validated JWT
does not receive updates when permissions change or the user logs out.
Immediate enforcement needs additional server-side state or checks. Token
lifetime and caching affect how long old authorization data may remain usable.

A useful rule of thumb is:

> The access token brings authorization information to the API. The API makes
> and enforces the final decision for the requested resource and action.

## Follow each token to its destination

```text
Authorization server
  ├── ID Token ─────→ Identity Garden
  └── access token ─→ Identity Garden ─→ Calendar API
```

Identity Garden consumes the ID Token. It carries the access token to the API.

Keeping those destinations in mind helps prevent a serious mistake: treating
an authentication result meant for the client as permission to access an API.

## Sources

- **[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)**<br />
  Defines the ID Token, its intended client audience, and the validation rules
  that distinguish it from an API credential.
- **[RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)**<br />
  Defines access tokens as credentials for accessing protected resources and
  establishes the client and resource-server roles.
- **[RFC 6750: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)**<br />
  Defines how clients present Bearer access tokens to resource servers and the
  security properties of bearer credentials.
- **[RFC 9068: JWT Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068)**<br />
  Defines an interoperable JWT access-token profile, including its `at+jwt`
  type and resource-server validation requirements.
- **[Keycloak 26.2.0 release notes: access-token header type](https://www.keycloak.org/2025/04/keycloak-2620-released)**<br />
  Documents the Keycloak behavior referenced in the implementation note about
  the access-token JOSE header type.
