# Performance

How the public site is measured, and where the results are written down. How each route is
rendered is in `rendering.md`.

## Targets

| Metric                          | Target |
| ------------------------------- | ------ |
| Largest Contentful Paint (LCP)  | 2.5 s  |
| Interaction to Next Paint (INP) | 200 ms |
| Cumulative Layout Shift (CLS)   | 0.1    |

**The targets are goals, not guarantees.** The result depends on the hosting, the traffic, the
content and third-party scripts.

## How to measure

Measure the deployed staging site, never `pnpm dev`: the dev server is much slower.

```bash
pnpm measure:performance --url https://<staging address>
pnpm measure:performance --url https://<staging address> --route /<heaviest page>
```

- It runs Lighthouse on the fixed routes plus the first post of the sitemap, on mobile and on
  desktop. It needs Chrome on this computer.
- Add the heaviest page with `--route`: the page with the most blocks or images on the staging
  site.
- Measure again after a significant change: a new block type, a layout change, a new dependency,
  or a new third-party script.
- **Mobile results are best effort.** Lighthouse runs mobile on a slow network with a slowed
  processor, so a miss there is not the same as a miss for most visitors.
- **INP** is measured on real visitors only. Lighthouse reports Total Blocking Time (TBT) instead,
  and the report shows TBT. Write down the INP of real visitors once the site has traffic.

## Third-party scripts

The public site has none. The Inter font is part of the site (`@fontsource-variable/inter`).

Before a script is added: write its reason here, measure again, and keep the number of scripts to a
minimum. If a script makes a target miss, write the decision here too.

| Script | Reason | Measured after adding | Decision |
| ------ | ------ | --------------------- | -------- |
| none   |        |                       |          |

## Results

Write each run as the table of the command, with the reason for each missed target and the decision
of the product owner (accepted or rejected) below it.

No measurement has been recorded yet. The staging site is the first one to measure.
