<img src="hero.svg" width="100%" alt="ThreadTide — Find the rhythm of your community">

<p align="center"><strong>Compare up to three subreddits and see when their top posts were published.</strong><br>
Chrome Manifest V3 · By <a href="https://github.com/0xSHSH">Shanmukh Sharma</a></p>

<p align="center"><a href="https://github.com/0xSHSH/threadtide/releases/download/v1.0.0-preview.1/ThreadTide.zip"><b>Download extension ↓</b></a> &nbsp; · &nbsp; <a href="#install">Install</a> &nbsp; · &nbsp; <a href="#reading-the-heatmap">Read the heatmap</a> &nbsp; · &nbsp; <a href="https://github.com/0xSHSH/threadtide/actions">Build checks</a> &nbsp; · &nbsp; <a href="LICENSE">MIT</a></p>

| Compare communities | Inspect a time slot |
|:---:|:---:|
| ![Dark comparison dashboard with synthetic sample data](screens/dark.png) | ![Light mode filtered by median score](screens/light.png) |

*Captured in Chromium with **Try demo**. All example posts and numbers are synthetic.*

## Should I post on Tuesday or Friday?

A viral outlier can dominate an average. Start with **post count**, switch to **median score**, then check the sample size beside each result. Select a cell to read the posts that shaped it. If the leading window changes when you raise the minimum from three posts to five, treat that result as tentative.

| Question | Tool |
|---|---|
| Do my audiences overlap? | Enter up to three names separated by commas. Each card shows its own best eligible window. |
| When is the discussion busiest? | Choose median comments and inspect the three leading slots. |
| Will the timing work in my city? | Change timezone. The extension recalculates the day and hour for each post without another request. |
| Can I keep the results? | Copy the ranked summary or export a CSV with every slot across the selected communities. |
| Can I work offline? | Use demo data, the last cached scan or a saved Reddit listing. |

## Install

1. Download [ThreadTide.zip](https://github.com/0xSHSH/threadtide/releases/download/v1.0.0-preview.1/ThreadTide.zip) and extract it.
2. Open `chrome://extensions` in desktop Chrome and enable **Developer mode**.
3. Click **Load unpacked** and choose the extracted folder containing `manifest.json`.
4. Pin ThreadTide. Select **Try demo** to explore without contacting Reddit.

Use **Open tab** before a long scan. Closing a toolbar popup stops its running requests. This preview is distributed through GitHub Releases.

## Scan a community

Open a public subreddit before launching ThreadTide to suggest its name when the search field is empty. Or enter `webdev, design, startups` and click **Analyze**. Click **Analyze** again for new data.

| Preset | Period | Requested posts per community | Minimum score |
|---|---|---:|---:|
| Quick | Month | 100 | 100 |
| Deep | Year | 500 | 1,000 |
| Viral | Year | 500 | 2,000 |
| Custom | Week, month, year or all time | 50–2,000 | Your choice |

Reddit may return fewer posts or block anonymous requests. The post limit is a request ceiling. Period and limit apply on the next scan. Minimum score, timezone, window size and ranking update locally.

## Reading the heatmap

- Rows represent weekdays. Columns use 24-hour local time in the selected zone. **Tue 10–12** includes 10:00 through 11:59.
- Brighter cells have higher values within the chosen community. Compare numbers across communities because each heatmap scales independently.
- **n** counts posts after filtering. Dotted cells have observations below the minimum. They stay visible but do not compete for the top three.
- Choose 1, 2, 3, 4 or 6-hour windows. Select a cell to filter the post list and **Show all** to reset.
- The sample comes from Reddit's top listing. It excludes many ordinary submissions and gives no denominator for overall success rates. Patterns describe past posts and cannot predict future votes.

## Local files and privacy

**Import JSON** reads a saved Reddit listing with a `data.children` array. Each child needs a `data` object with subreddit, id, created_utc and score. Files are limited to 8 MB, 6,000 rows and three communities. Imports stay in memory and leave your cached live scan intact.

ThreadTide uses **activeTab** for the current subreddit suggestion, **storage** for preferences and the latest successful scan, and **www.reddit.com** for public listings. Requests omit cookies. No third-party analytics or remote fonts. **Clear local data** removes the cache and settings.

If Reddit returns 403, try a permitted saved listing or the demo. For 429, wait before retrying. Private communities and authenticated API access are outside this preview.

## Development

Run `node tests.js` and `node --check popup.js`. The [workflow](.github/workflows/check.yml) builds PNG icons, loads the unpacked extension in Chromium, checks filters and CSV output, simulates API responses and publishes ZIPs with SHA-256 checksums. The separate public endpoint probe is informational.

[Report a bug](https://github.com/0xSHSH/threadtide/issues) with your Chrome version and scan settings. Remove sensitive browsing data before sharing screenshots.


---

If you found this repository useful, you can support [Shanmukh Sharma’s open-source work](https://buymeacoffee.com/shanmukhsharma).

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=000000)](https://buymeacoffee.com/shanmukhsharma)
