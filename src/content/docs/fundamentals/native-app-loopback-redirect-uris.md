---
title: "Loopback Redirect URIs: Returning to a Native Application"
status: reviewed
level: fundamental
tags:
  - oauth
  - native-apps
  - redirect-uri
  - loopback
  - pkce
  - security
---

In
[Authorization Code with PKCE: Follow the Flow](/fundamentals/authorization-code-with-pkce/),
we did not decide where the Identity Garden app runs. Now imagine that it is a
desktop application installed on your computer.

It can open the system browser and send you to a remote
[authorization server](/glossary/#authorization-server). But after you
sign in, how can the authorization server return an
[authorization code](/glossary/#authorization-code) to an application
running on your own device?

A loopback [redirect URI](/glossary/#redirect-uri) is one answer. Identity
Garden temporarily listens for the expected callback on the local device. The
redirect URI tells the browser where to send that request. It looks unusual
because it contains a local address and a port selected when the flow starts:

```text
http://127.0.0.1:49152/oauth/callback
```

This is a narrow mechanism for native applications. It is not permission to
use HTTP for ordinary web application callbacks.

## What counts as a native application?

A [native application](/glossary/#native-application) is installed and
runs on the user's device. This includes mobile applications, desktop
applications, and command-line tools.

OAuth normally treats native applications as
[public clients](/glossary/#public-client). Copies of the application and
its configuration are distributed to users. A shared `client_secret` placed
inside every copy can therefore be extracted and cannot be treated as secret.

RFC 8252 requires native applications to open the authorization request in a
browser security context separate from the application. This is called an
[external user agent](/glossary/#external-user-agent). The browser can
reuse the user's existing authorization-server session, and the application
does not directly handle the user's login credentials.

A system browser tab presented inside the app can meet this boundary when
the operating system isolates it. An app-controlled embedded WebView does not.

## The remote server does not call the local application

The word *redirect* can make the flow sound as if the remote authorization
server connects directly to the user's computer. That is not what happens.

The local listener is a small, temporary HTTP server created by Identity
Garden. It waits for the browser to deliver one expected callback.

```text
1. Identity Garden starts a temporary HTTP listener on the local device.
2. Identity Garden opens the remote authorization endpoint in the browser.
3. The authorization server returns an HTTP redirect to the browser.
4. The browser follows the redirect to the loopback address.
5. The local Identity Garden listener receives the code and state.
```

The browser participates in both navigations:

```mermaid
sequenceDiagram
    actor User
    participant App as Identity Garden Desktop
    participant Browser as System Browser
    participant AS as Authorization Server
    participant Listener as Local Loopback Listener

    App->>Listener: Start listening on a temporary local port
    App->>App: Create state, verifier, and challenge
    App-->>Browser: Open Authorization Request
    Browser->>AS: Request + loopback redirect URI + challenge
    AS->>User: Authenticate and request approval when needed
    User-->>AS: Complete interaction
    AS-->>Browser: 302 redirect with code + state
    Browser->>Listener: GET callback on the local device
    Listener-->>App: Deliver code + state
    App->>App: Validate state and expected issuer context
    App->>AS: Redeem code + verifier at token endpoint
    AS-->>App: Token response
```

The browser first opens an outbound internet connection to the authorization
server and sends the Authorization Request. The authorization server returns
the `302` response through that existing connection. It does not start a new
inbound connection to the user's computer.

After receiving the `302`, the browser reads its `Location` header and opens a
separate connection to the callback URI. For a loopback redirect, this second
connection stays on the local device and reaches the temporary listener.

## Why HTTP is allowed here

OAuth security guidance normally requires HTTPS redirect URIs because an
authorization response must not be exposed while travelling over a network.

A [loopback address](/glossary/#loopback-address) identifies the local
device itself. Traffic to the IPv4 address `127.0.0.1` or the IPv6 address
`[::1]` is not routed across the internet. RFC 8252 therefore permits the
`http` scheme for loopback redirect URIs used by native applications.

The recommended design combines:

```text
native application + literal loopback address
```

It does not apply to a public hostname, a private LAN address, or an ordinary
web application redirect. For those destinations, HTTP would expose the
authorization response to the network.

## Literal loopback addresses

The recommended forms are:

```text
http://127.0.0.1:{port}/callback
http://[::1]:{port}/callback
```

The native app uses the same IP address on which it opened the listener.
`localhost` is less predictable because different devices can resolve that
name differently.

RFC 8252 calls `localhost` **not recommended**, rather than banning it. The
literal address avoids hostname-resolution and interface-binding surprises.

Loopback redirects can use either the IPv4 or IPv6 form. The application
should not assume that one particular form works on every device. RFC 8252
recommends trying both and using an address on which the listener opened
successfully.

## Why the port can change

Several applications may already be using local ports, so one fixed port may
not always be available. Identity Garden can ask the operating system to
select a currently available port each time it starts the flow. Such a
short-lived, automatically selected port is called an
[ephemeral port](/glossary/#ephemeral-port):

```text
conceptual native loopback registration:
  http://127.0.0.1/oauth/callback

redirect sent in this Authorization Request:
  http://127.0.0.1:49152/oauth/callback
```

For a registered native loopback redirect, RFC 8252 requires the authorization
server to allow the client to select an available port when it sends the
Authorization Request. The comparison therefore works like this:

```text
scheme          -> exact match: http
loopback address -> exact match: 127.0.0.1
path             -> exact match: /oauth/callback
port             -> may vary for this native loopback request
```

The standards-defined exception is not a general `*` wildcard. It changes only
the comparison of the port component for a native loopback redirect. Arbitrary
subdomains, paths, query components, or non-loopback addresses remain invalid.

This example describes the comparison required by the native-app guidance. It
is not a universal syntax that can be pasted into every authorization-server
admin console. A product may represent the native loopback policy through an
application type, a client profile, a special redirect rule, or another
configuration mechanism. Some products may not support this narrow exception
at all. Therefore, registering `http://127.0.0.1/oauth/callback` does not by
itself guarantee that the server will accept the same address with an
ephemeral port. This is an implementation limitation, not a different rule in
RFC 8252.

OAuth's public-versus-confidential client type is not enough to distinguish a
SPA from a native application: both can be public clients. The loopback address
alone is not enough either, because a browser application can also run on
`127.0.0.1`. The administrator must configure the redirect policy for the
actual deployed application and verify how that authorization-server product
implements the native port exception.

If the product cannot express this rule precisely, a fixed local port,
platform-claimed redirect, or another redirect mechanism may fit better. A
broad wildcard changes more than the port and can accept destinations the app
never intended to use.

Sometimes a team may still need an implementation-specific exception. Before
accepting it, document why the standard approach is not available, confirm
the exact addresses and paths that become valid, and keep the client isolated
from production. Limit its scopes and use test data. A pattern that accepts
any local port and any path creates a larger attack surface than the RFC 8252
exception, which allows only the port to vary.

The authorization server also records the redirect URI used in the
Authorization Request together with the issued code. When the client includes
`redirect_uri` in the Token Request, it must use the same value, including the
selected port.

## Local development is not automatically a native app

Now consider a developer running a React or Ionic application with a local
development server:

```text
http://localhost:3000
```

The application still runs as JavaScript in the browser. It is a browser-based
client, not a native application using a loopback callback listener. The
native-app exception for a changing loopback port therefore does not justify a
redirect pattern such as:

```text
http://localhost:*/*
```

Modern OAuth security guidance requires exact redirect-URI matching. The
authorization server can register several complete development callbacks, but
each one should be explicit:

```text
http://localhost:3000/oauth/callback
http://localhost:3001/oauth/callback
```

These HTTP examples assume a provider permits local development callbacks.
Exact matching alone does not authorize HTTP: use HTTPS for deployed web
applications and keep development exceptions in a separate client registration.

Using a different `client_id` for each application is good isolation, but it
does not make a wildcard safe. An attacker can use the public `client_id` of
one application together with a port, path, and PKCE challenge chosen by the
attacker. If the wildcard accepts that redirect, the attacker receives the
code and already knows the matching verifier.

This is different from intercepting the callback of a transaction created by
the legitimate application:

```text
Attacker starts a new transaction using another app's public client_id
  -> attacker chooses the redirect, state, verifier, and challenge
  -> wildcard validation sends the code to the attacker's port
  -> PKCE does not help because the attacker created the verifier

Attacker intercepts a callback from the legitimate app's transaction
  -> legitimate app created the verifier
  -> PKCE prevents token exchange unless the verifier is also stolen
  -> the attacker may still disrupt the flow
```

The wildcard does not itself decide which local process receives a request.
The callback contains one concrete port, and the browser connects to that
port. The problem is that the wildcard lets an attacker persuade the
authorization server to approve a concrete attacker-controlled port in the
first place.

For a callback on the victim's loopback address, the attacker must also control
a receiving process on that device, or a vulnerable local service. Owning a
port on a remote computer does not receive the victim's loopback traffic.

The need to run several local applications at once is real, but it is a
separate configuration problem:

```text
OAuth redirect URI
  -> where the authorization server may return the response

communication between local applications
  -> application ports, Cross-Origin Resource Sharing (CORS),
     and development proxies
```

A shared codebase can also produce different OAuth clients. An Ionic
application served in a browser is browser-based. The same code packaged with
Capacitor and installed on iOS or Android is treated as a native application.
A desktop package can have another redirect mechanism again. Client
registration should follow the deployed application and its security
boundaries, not only the source-code framework.

:::note[Localhost does not make an application native]
The native loopback exception is defined by how the deployed application
receives the callback. It is not activated merely by using `localhost` during
development.
:::

The local SPA server and a native loopback listener can use similar-looking
addresses, but they have different lifecycles:

| Local browser application | Native application with loopback redirect |
| --- | --- |
| The development server usually runs for the whole development session | The application opens a listener when it starts an authorization flow |
| Its callback path remains available while that server is running | The listener waits for the expected callback and then closes |
| The port normally belongs to the running application configuration | The application can request a new available port for the transaction |
| The browser loads the SPA route and its JavaScript processes the response | The browser delivers the response to the native application's local listener |

Neither design creates a lasting connection to the authorization server. In
both cases, the authorization server sends a redirect to the browser, and the
browser makes a new request to the callback URI.

## Why the listener binds only to loopback

Opening a local listener is an implementation responsibility. Identity Garden
should make it accept connections only through the device's loopback network
interface and only for as long as needed to receive the expected callback.

Binding to addresses such as these has a different meaning:

```text
0.0.0.0
::
```

They can make the listener accept connections through non-loopback network
interfaces. Depending on the operating system, firewall, and network, that can
expose the callback listener beyond the local device.

A careful implementation has a small and clear job. It:

- creates fresh transaction state before opening the browser
- accepts only the expected callback path, HTTP method, and parameters
- validates `state` before continuing
- stops or disables the listener after the transaction finishes or expires
- does not log the complete callback URL or authorization code
- returns a minimal browser page telling the user that they can return to the
  application.

These controls do not turn the listener into a general-purpose local web
server. Its job is deliberately small and temporary.

## A local process may race for the callback

Another process on the same device may try to bind the selected port first or
otherwise receive the redirect. Platform behaviour differs, but the important
threat is the same: a malicious application may obtain the authorization code
or prevent Identity Garden from receiving it.

[PKCE](/glossary/#pkce) limits the consequence of code interception.
Identity Garden creates the verifier before opening the browser and sends only
the derived challenge in the Authorization Request. A process that steals the
code but does not know the verifier cannot redeem the code for tokens.

PKCE does not guarantee that Identity Garden receives the callback. An
attacker that captures or disrupts it may still cause the flow to fail. PKCE
protects against token theft from the intercepted code. It does not guarantee
that the flow can finish, and it does not repair an overly exposed listener.

## Redirect validation and PKCE solve different problems

The authorization server still validates the redirect URI. Without that
check, an attacker could create a transaction using the real public
`client_id`, an attacker-controlled callback, and the attacker's own PKCE
challenge. PKCE would not help because the attacker would know the verifier
for the transaction they started.

The controls answer different questions:

| Control | Question it answers |
| --- | --- |
| Redirect-URI validation | Is this an allowed destination for this client? |
| PKCE | Does the client redeeming the code know its matching verifier? |
| `state` | Does this callback belong to the application transaction that is waiting for it? |
| Loopback-only listener | Is the local callback service limited to the local device? |

This design applies them at their respective boundaries. The
[threat model](/fundamentals/authorization-code-flow-threat-model/#start-with-the-question-not-the-parameter)
explains when protocol controls can provide overlapping protection.

## Other native-app redirect options

Loopback is not the only way for a browser to return to a native application.
RFC 8252 describes three main patterns.

- With a claimed HTTPS redirect, the operating system opens a verified web
  address in the associated application.
- With a private-use URI scheme, the application registers its own kind of
  address with the operating system.
- With a loopback redirect, the browser sends an HTTP request to a temporary
  local listener.

| Pattern | Example | Main consideration |
| --- | --- | --- |
| Claimed HTTPS redirect | `https://app.example/oauth/callback` | The operating system must verify that the application is associated with the domain |
| Private-use URI scheme | `com.example.app:/oauth/callback` | Another application may register the same scheme, so use a scheme based on a domain under the publisher's control and require PKCE |
| Loopback redirect | `http://127.0.0.1:{port}/oauth/callback` | Suitable for applications able to open a temporary local listener |

With a claimed HTTPS redirect, the operating system verifies that the
application is associated with the domain. Private-use schemes are common on
mobile platforms. Loopback redirects are particularly useful for desktop
applications and some command-line tools.

The right option depends on the operating system and application environment.
A command-line tool running on a remote machine, or on a machine without a
usable browser, may need a different interaction model. A loopback redirect
should not be forced into an environment where the user's browser cannot reach
the same device.

## The narrow mental model

```text
The application talks to the remote authorization server.
The browser carries the authorization response back to the device.
The loopback listener receives it locally.
PKCE prevents the code alone from being enough to obtain tokens.
```

This resolves the apparent contradiction: the authorization server remains
remote, while the final browser navigation can still target the local device.
HTTP is permitted because that last hop stays on the local device. A literal
loopback address is the recommended way to make that boundary explicit.

For the PKCE mechanism itself, see
[PKCE: Why the Authorization Code Needs Proof](/fundamentals/pkce-why-the-code-needs-proof/).
For the surrounding checks, see the
[Authorization Code Flow threat model](/fundamentals/authorization-code-flow-threat-model/).

## Sources

- **[RFC 8252: OAuth 2.0 for Native Apps](https://www.rfc-editor.org/rfc/rfc8252)**<br />
  Defines native-app redirect options, the loopback HTTP exception, ephemeral
  ports, and the requirement to use an external user-agent.
- **[RFC 7636: Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636)**<br />
  Defines the PKCE protection required when a public native client redeems an
  authorization code.
- **[RFC 9700: OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700)**<br />
  Provides current redirect-URI and authorization-code security guidance that
  complements the native-app profile.
