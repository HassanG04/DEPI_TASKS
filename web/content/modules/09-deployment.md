---
title: Deployment
order: 9
phase: cloud
status: completed
icon: rocket
summary: Shipping data products with CI/CD, packaging, environment configuration, health checks and smoke tests.
skills:
  - CI pipelines with linting, tests and builds
  - Automated packaging and cloud deployment
  - Environment-based configuration and secret hygiene
  - Health endpoints and post-deploy smoke tests
  - Preview → verify → promote release flow
tools: [GitHub Actions, Azure App Service, Vercel, Node.js, Python]
evidence:
  - label: NVIP deployment workflow, package → deploy → smoke test
    href: /capstone#stack
    maturity: production
  - label: This website, built by Astro and deployed to Vercel
    href: /#evidence
    maturity: production
capstone: Every capstone release is packaged with its model assets and checked through health and scientific smoke requests.
---

Code that only runs on a laptop isn't finished. This module covered the path to production: automated checks on every push, reproducible packaging, configuration through the environment, and verifying a deployment instead of assuming it worked.

I owned the capstone's Azure deployment workflow. It prepares model assets, deploys to App Service, and confirms the running commit through `/api/health` before the release counts as done. This website follows a lighter version of the same flow: CI, a preview deployment, browser verification, then production.
