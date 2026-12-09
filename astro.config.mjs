import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

export default defineConfig({
  site: 'https://identity-garden.github.io',
  integrations: [
    mermaid({
      autoTheme: true,
      enableLog: false,
      mermaidConfig: {
        // The diagrams are maintained in this repository. `loose` allows
        // trusted Mermaid nodes to link to sections within an article.
        securityLevel: 'loose',
        sequence: {
          useMaxWidth: true,
          wrap: true,
        },
      },
    }),
    starlight({
      title: 'Identity Garden',
      description:
        'A practical path through OAuth, OpenID Connect, and digital identity.',
      social: [
        {
          icon: 'github',
          label: 'Identity Garden on GitHub',
          href: 'https://github.com/identity-garden/identity-garden.github.io',
        },
      ],
      sidebar: [
        { label: 'Start here', link: '/' },
        {
          label: 'Concepts',
          items: [
            {
              label: 'Explore concepts',
              link: '/concepts/',
            },
            {
              label: 'Authentication versus authorization',
              link: '/fundamentals/authentication-vs-authorization/',
            },
            {
              label: 'ID Token vs Access Token',
              link: '/fundamentals/id-token-vs-access-token/',
            },
            {
              label: 'Why the authorization code needs proof',
              link: '/fundamentals/pkce-why-the-code-needs-proof/',
            },
            {
              label: 'Native application loopback redirects',
              link: '/fundamentals/native-app-loopback-redirect-uris/',
            },
          ],
        },
        {
          label: 'Flows',
          items: [
            {
              label: 'Explore flows',
              link: '/flows/',
            },
            {
              label: 'Choose the right OAuth 2.0 mechanism',
              link: '/fundamentals/choose-the-right-oauth-flow/',
            },
            {
              label: 'Authorization Code with PKCE',
              link: '/fundamentals/authorization-code-with-pkce/',
              attrs: {
                'data-learning-path': 'authorization-code-pkce',
                'data-learning-path-label': 'Authorization Code with PKCE',
                'data-path-label': 'Follow the flow',
              },
            },
            {
              label: 'Threats, checks, and common mistakes',
              link: '/fundamentals/authorization-code-flow-threat-model/',
              attrs: {
                'data-learning-path': 'authorization-code-pkce',
                'data-learning-path-label': 'Authorization Code with PKCE',
                'data-path-label': 'Test boundaries',
              },
            },
          ],
        },
        { label: 'Glossary', link: '/glossary/' },
      ],
      customCss: ['./src/styles/custom.css'],
      components: {
        Footer: './src/components/Footer.astro',
        PageTitle: './src/components/ArticleTitle.astro',
      },
    }),
  ],
});
