# Security and data handling

## Scope of the public repository

This repository is an open-source learning edition. Its data is fictional and its contact QR code is the author's explicit opt-in contact method.

Never commit or publish:

- access tokens, API keys, cookies, authentication headers, or local environment files;
- source-system exports, account identifiers, employee identifiers, or raw organization paths;
- screenshots, logs, analytics payloads, or support records containing private information;
- production deployment configuration unless it has been independently reviewed for public release.

## Reporting a security issue

Please do not post a suspected secret or a reproducible private-data path in a public issue. Use the repository owner's GitHub profile to request a private contact channel and share the minimum necessary detail.

## Maintainer checklist

- Review `git diff --check` and `git status --short` before every push.
- Search for unexpected URLs, credentials, and personal identifiers before publication.
- Run `npm run validate`.
- Treat a contact method as opt-in, scoped content; never reuse it in generated data or analytics.
