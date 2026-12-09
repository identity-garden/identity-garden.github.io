---
title: "Choose the Right OAuth 2.0 Flow"
description: Start from the actor, device, and access requirement before choosing an OAuth 2.0 or OpenID Connect mechanism.
status: reviewed
level: fundamental
tags:
  - oauth
  - oidc
  - architecture
  - grant-types
---

Suppose you are building three applications:

- Identity Garden wants permission to display a user's calendar
- a background service synchronizes system data without a user
- a television needs the user to approve access using their phone.

All three applications may use OAuth 2.0, but they should not start in the same
place. The right choice depends on **who is acting**, **whether a user is
present**, and **what the client can safely do**.

This is why “Which OAuth 2.0 flow should I use?” is not answered by picking the
most familiar name. Start with the architecture and the authority you need.

## First, separate the decisions

“OAuth flow” is useful informal language, but lists of flows often combine
different kinds of mechanisms:

- a [grant type](/glossary/#grant-type) describes the mechanism a
  [client](/glossary/#client) uses to obtain tokens from the
  [authorization server](/glossary/#authorization-server)
- a response type and response mode describe what returns through the user
  agent and how it is delivered
- a client authentication method describes how a client authenticates to the
  authorization server
- a [refresh token](/glossary/#refresh-token) can continue previously granted
  access
- extensions can protect request parameters, authorization responses, or
  tokens. We will place PAR, JAR, JARM, and DPoP in this group below.

These choices can be combined. For example, an application can use
Authorization Code with [Proof Key for Code Exchange (PKCE)](/glossary/#pkce),
authenticate at the token endpoint, receive a
refresh token, and use additional protocol protections. That is not four
competing flows.

:::note[Begin with authority, not the client secret]
Whether an application can protect credentials matters, but it is not enough
to select a grant. First ask whether the software acts for a user or in its own
name, and how that authority should be established.
:::

## Choose how the authority begins

The two branches below provide an orientation. A real design still needs a
threat model and may need to follow an ecosystem profile.

The diagrams use questions to reach a candidate mechanism. The next step is to
check whether the provider supports it and whether its conditions fit the
application.
On a narrow screen, scroll a diagram sideways to read its labels.

### Is a user involved in the process?

```mermaid
flowchart TD
    accTitle: Choose a user interaction
    accDescr: Use Authorization Code with PKCE for a suitable browser redirect. For a separate device, consider Device Authorization when the user opens a verification link, or CIBA when the provider can initiate authentication for an identified user.
    Start([A user is involved])
    Browser{Can the process use<br/>a browser redirect?}
    Reach{How does the request<br/>reach the user?}
    Code[Authorization Code<br/>with PKCE]
    Device[Device Authorization<br/>Grant]
    CIBA[CIBA]
    Reconsider[Reconsider the interaction<br/>and trust model]

    Start --> Browser
    Browser -->|Yes| Code
    Browser -->|No| Reach
    Reach -->|Opens link or code| Device
    Reach -->|Provider contacts user| CIBA
    Reach -->|Neither| Reconsider

    classDef question fill:#f7f3e8,color:#302d22,stroke:#bcae79,stroke-width:2px;
    classDef outcome fill:#edf6f1,color:#173f35,stroke:#78a994,stroke-width:2px;
    classDef boundary fill:#f2edf7,color:#382848,stroke:#9b83ae,stroke-width:2px;

    class Start,Browser,Reach question;
    class Code,Device,CIBA outcome;
    class Reconsider boundary;
```

### No user interaction begins the request

First check whether the client is continuing access that was already granted:

- If it still has a valid [access token](/glossary/#access-token) for this
  resource and action, use that token.
- If it needs a replacement access token under the same grant, use a refresh
  token when one was issued and its use is still permitted. This includes
  [continued or offline access](#decide-separately-whether-access-must-continue).

The branch below starts with a new token context or authority arranged directly
for a client. Token Exchange is a candidate only when the client has a token
the server accepts for the requested exchange. Possessing any token is not
enough.

```mermaid
flowchart TD
    accTitle: Choose authority without a new user interaction
    accDescr: After checking existing access and refresh tokens, consider Token Exchange for a supported change of token context, or Client Credentials for authority arranged directly for the client. Otherwise revisit how authority will be obtained.
    Start([Need a new token context])
    ExistingToken{Existing token + supported<br/>change of context?}
    OwnAuthority{Client has its own<br/>pre-arranged authority?}
    Exchange[Token Exchange]
    ClientCredentials[Client Credentials]
    Reconsider[Reconsider the interaction<br/>and trust model]

    Start --> ExistingToken
    ExistingToken -->|Yes| Exchange
    ExistingToken -->|No| OwnAuthority
    OwnAuthority -->|Yes| ClientCredentials
    OwnAuthority -->|No| Reconsider

    classDef question fill:#f7f3e8,color:#302d22,stroke:#bcae79,stroke-width:2px;
    classDef outcome fill:#edf6f1,color:#173f35,stroke:#78a994,stroke-width:2px;
    classDef boundary fill:#f2edf7,color:#382848,stroke:#9b83ae,stroke-width:2px;

    class Start,ExistingToken,OwnAuthority question;
    class Exchange,ClientCredentials outcome;
    class Reconsider boundary;
```

The two branches identify different starting points:

| Mechanism | Who is acting? | Good fit | Important boundary |
| --- | --- | --- | --- |
| **Authorization Code with PKCE** | A client acts with authority connected to a user interaction | Web applications with a suitable redirect architecture, and native applications using an external browser | [Public clients](/glossary/#public-client) must use PKCE. Current security guidance recommends PKCE for confidential clients too |
| **Client Credentials** | A [confidential client](/glossary/#confidential-client) acts in its own name | A service or background job uses authority arranged directly for that client | It does not represent a signed-in user or automatically provide user delegation |
| **Device Authorization Grant** | A user authorizes a client running on an input-constrained device | Televisions, consoles, printers, and similar devices that lack a suitable browser or keyboard | The user completes the interaction on another device. It is not a shortcut for ordinary browser applications |
| **Client-Initiated Backchannel Authentication (CIBA)** | A client initiates OpenID Connect authentication and the user interacts through an authentication device | Decoupled, ecosystem-controlled use cases such as an interaction started at a service desk or terminal | It requires provider support, client authentication, and a safe way to identify and reach the intended user |
| **Token Exchange** | A client presents an existing security token to request another token | Delegation, impersonation, or changing token context across a service chain | It does not create authority from nothing. The authorization server must define what may be exchanged and preserved |

## Why Identity Garden starts with Authorization Code and PKCE

Our first complete example has a user. Identity Garden wants permission to
display that user's calendar, and the user can interact with the calendar
provider in a browser. Our example also uses OpenID Connect to sign the user
in and receive an [ID Token](/glossary/#id-token). OAuth and PKCE alone do not
define that authentication result.

Authorization Code keeps access tokens out of the authorization response. The
client exchanges a short-lived code at the token endpoint instead. PKCE binds
that code to the client transaction that started the request, so obtaining the
code alone should not be enough to redeem it.

This combination gives us a useful first path because it shows:

- authentication and delegated authorization in one familiar interaction
- the browser-carried front channel and direct token-endpoint back channel
- separate jobs for the authorization code, ID Token, and access token
- security controls such as `state`, OpenID Connect `nonce`, exact redirect
  URI validation, and PKCE.

Continue with [Authorization Code with PKCE: Follow the Flow](/fundamentals/authorization-code-with-pkce/)
when this matches your use case.

## When a workload acts in its own name

Now imagine a scheduled Identity Garden [workload](/glossary/#workload)
generating aggregate system
health metrics. No user is signing in, and the service is not acting with a
particular user's delegated calendar authority.

The Client Credentials grant can fit when a confidential client has its own
pre-arranged authorization. The client authenticates to the authorization
server and requests an access token for that client context.

The fact that both participants are backend services is not enough to choose
Client Credentials. If the downstream service needs to know that an action is
performed for a user or another actor, replacing that context with the calling
service's own identity can silently change or broaden the authorization model.

## When the current device cannot handle the interaction

The Device Authorization Grant is designed for a client on a device with
limited input capability or no suitable browser. The client obtains a device
code and asks the user to continue on another device. The first device polls
the token endpoint while the user reviews the request elsewhere.

The client must respect the polling interval and `slow_down` responses and
stop when the request expires or is denied. Users should approve only a
request they initiated on the intended device: an attacker can send them a
real verification link for the attacker's own device request.

CIBA solves a different problem. It is an OpenID Connect authentication flow
in which the client initiates authentication without redirecting the user's
browser from the device consuming the service. The client sends a direct
request to the OpenID Provider, authenticates using its registered client
authentication method, and includes exactly one supported hint for the
user to authenticate: a `login_hint_token`, `id_token_hint`, or `login_hint`.
The hint helps the provider locate the intended user. It is not proof of that
user's identity.

The provider then initiates authentication through an out-of-band mechanism on
an authentication device. A notification in a mobile app is a common design,
but CIBA does not require one particular notification channel. The consumption
device may even be controlled by somebody else, such as an agent at a service
desk, while the user reviews the request on their own device.

An optional `binding_message` can display the same short transaction cue on
the consumption and authentication devices. The user can compare it before
approving the request. This helps connect the two interactions, but does not
replace user authentication or the provider's authorization decision.

Neither mechanism is a generic improvement over Authorization Code. Choose it
because the user interaction requires it and the authorization server supports
it.

The difference is easiest to remember by following how the request reaches
the user:

| Question | Device Authorization Grant | CIBA |
| --- | --- | --- |
| How does the interaction begin on the other device? | The user opens the verification URI and provides or confirms the user code | The client sends a backchannel request with one supported user hint, and the provider initiates out-of-band authentication |
| Who controls the device consuming the service? | Usually the user operating the constrained client | Not necessarily the user. It may be an agent-operated or shared device |
| How can the user connect the two interactions? | The verification URI and user code bind the user interaction to the device request | An optional `binding_message` can provide a matching visual cue on both devices |
| How does the client obtain the result? | The device client polls the token endpoint | The registered CIBA delivery mode is Poll, Ping, or Push |

## Decide separately whether access must continue

After a user-facing authorization flow succeeds, an access token eventually
expires. If the client must continue acting with the previously granted
authority, the authorization server may issue a
refresh token.

A refresh token is not a separate way to start authorization. It is presented
only to the token endpoint to request new access tokens within the permitted
authorization.

OpenID Connect defines the `offline_access` scope to request a refresh token
that can support access when the user is no longer present. The provider must
obtain consent for offline access. The request normally includes
`prompt=consent`. The specification permits other established conditions for
obtaining that consent. It also requires a response type that returns an
authorization code. If those conditions are missing, the provider ignores the
`offline_access` part, not necessarily the entire authentication request.
Refresh tokens are also used outside this particular OpenID
Connect offline-access request.

Some products use **offline token** as the name of a special long-lived
credential or policy. That name is product-specific. Do not assume every
refresh token is an offline token, or that adding `offline_access` guarantees
one will be issued.

For example, Keycloak uses an offline token with the Refresh Token Grant at
the token endpoint to obtain new, short-lived access tokens. This is not
OAuth Token Exchange. Keycloak applies separate offline-session policies. When
**Revoke Refresh Token** is enabled, the application must store the
replacement offline token returned after refresh.

Unattended access increases the time available to misuse a stolen credential.
Its design must include secure storage, narrow audience and authority, expiry
and inactivity rules, rotation or reuse detection where applicable,
revocation, monitoring, and recovery.

For public clients, current OAuth security guidance requires refresh-token
rotation or sender-constrained refresh tokens, which are bound to a
client-held key. Rotation must support detecting reuse of an old token.
Merely issuing a different string is not the complete protection.

## Recognize choices that should stay in the past

The **Resource Owner Password Credentials grant** asks the client to collect
the user's password. Current OAuth security best practice says it **must not be
used**. It exposes credentials to more software, trains users to enter them
outside the authorization server, and does not fit modern multi-step or
cryptographic authentication.

The **Implicit grant** returns an access token through the authorization
response. Current guidance says clients should not use it unless its leakage
and injection risks are comprehensively mitigated. New applications should
normally use a response type that returns an authorization code and obtain
tokens from the token endpoint instead.

Finding either mechanism in an older diagram does not make it an appropriate
fallback for a new design.

## Add protections after choosing the interaction

Some names commonly placed on “flow” diagrams answer a later security
question:

- **Pushed Authorization Requests (PAR)** sends the authorization request
  parameters in a direct request before the browser interaction
- **JWT-Secured Authorization Request (JAR)** protects authorization request
  parameters in a signed JSON Web Token (JWT), optionally encrypted
- **JWT Secured Authorization Response Mode (JARM)** protects the authorization
  response inside a signed and optionally encrypted JWT
- **Demonstrating Proof of Possession (DPoP)** binds a token to a cryptographic
  key controlled by the client. An attacker who steals only the token cannot
  use it without also proving
  possession of the matching private key. This is called sender-constraining
  the token.

Sender constraint assumes the recipient validates the proof and its binding
to the token. It does not stop malicious code that can use the client's
private key from acting as that client.

These mechanisms can strengthen suitable flows, but they do not decide whether
a user is present, a workload acts for itself, or a constrained device needs a
second screen. Select them from the threat model and the profile required by
your ecosystem.

## Keep the selection model

When choosing an OAuth or OpenID Connect mechanism, ask in this order:

1. **Whose authority is needed?** A user, the client itself, or an existing
   delegated actor?
2. **How can the user interact?** In a browser here, on another device, or
   through a supported decoupled channel?
3. **Must access continue without the user?** If so, define the refresh and
   offline-access policy separately.
4. **What must be protected?** Add client authentication, request and response
   protections, sender constraint, and lifecycle controls based on the threat
   model.

The result is rarely “choose one flow and you are done.” It is a small set of
compatible decisions, each with its own security boundary.

## Sources

- **[RFC 9700: Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700)**  
  Provides current guidance for Authorization Code with PKCE and explains why
  the Resource Owner Password Credentials grant must not be used and the
  Implicit grant should be avoided.
- **[RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)**  
  Defines the core grant model, Authorization Code, Client Credentials,
  refresh tokens, client types, and extension grants.
- **[RFC 8628: OAuth 2.0 Device Authorization Grant](https://www.rfc-editor.org/rfc/rfc8628)**  
  Defines the flow for devices with limited input capability or no suitable
  browser and the interaction on a separate user device.
- **[RFC 8252: OAuth 2.0 for Native Apps](https://www.rfc-editor.org/rfc/rfc8252)**\
  Explains external-browser authorization, redirect options, and PKCE for
  installed applications.
- **[RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693)**  
  Defines how a client presents a security token to request another token and
  distinguishes delegation and impersonation semantics.
- **[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)**<br />
  Defines OpenID Connect authentication and the `offline_access` request,
  including its consent and response-type conditions.
- **[OpenID Connect CIBA Core 1.0](https://openid.net/specs/openid-client-initiated-backchannel-authentication-core-1_0-final.html)**  
  Defines decoupled, client-initiated authentication and the roles of the
  consumption and authentication devices.
- **[Keycloak Server Administration Guide: Offline access](https://www.keycloak.org/docs/latest/server_admin/index.html#_offline-access)**\
  Documents Keycloak's offline tokens, separate session policies, and
  replacement-token handling when refresh-token revocation is enabled.
- **[RFC 9101: JWT-Secured Authorization Request](https://www.rfc-editor.org/rfc/rfc9101)** and **[RFC 9126: Pushed Authorization Requests](https://www.rfc-editor.org/rfc/rfc9126)**  
  Define JAR and PAR as protections for authorization requests rather than
  alternative user-interaction models.
- **[OAuth 2.0 JARM](https://openid.net/specs/oauth-v2-jarm-final.html)** and **[RFC 9449: Demonstrating Proof of Possession](https://www.rfc-editor.org/rfc/rfc9449)**  
  Define protected authorization responses and DPoP sender-constrained tokens,
  illustrating security layers that can be combined with a chosen grant.
