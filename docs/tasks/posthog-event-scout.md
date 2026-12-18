# Q4.3 Event Scout: PostHog

## Intent
Connect the AIPH3 Vite/React copy to PostHog for pageview and click verification on its Vercel deployment using the official browser snippet in `index.html`; do not install npm packages.

## Acceptance criteria
- Load PostHog's official browser snippet from its CDN with the supplied public project token and US API host.
- Enable Autocapture and identified-only person profiles; disable Session Replay and retain default protection of input values/passwords.
- Register the analytics behavior and preserve stable feature IDs.
- Do not change `package.json`; report verification limitations if Node/npm are unavailable.
