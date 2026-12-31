# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m18-dev.spec.ts >> the one who runs the game sees everybody, goes to them and helps; nobody else hears of it
- Location: tests/e2e/m18-dev.spec.ts:51:1

# Error details

```
Test timeout of 600000ms exceeded.
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic:
    - alert [ref=e195]:
      - strong [ref=e196]: Connection lost
      - generic [ref=e197]: Reconnecting…
    - option "As it likes" [selected]
    - option "Clear"
    - option "Rain, or what falls there"
```