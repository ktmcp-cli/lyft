![Banner](https://raw.githubusercontent.com/ktmcp-cli/lyft/main/banner.svg)

> "Six months ago, everyone was talking about MCPs. And I was like, screw MCPs. Every MCP would be better as a CLI."
>
> — [Peter Steinberger](https://twitter.com/steipete), Founder of OpenClaw
> [Watch on YouTube (~2:39:00)](https://www.youtube.com/@lexfridman) | [Lex Fridman Podcast #491](https://lexfridman.com/peter-steinberger/)

# Lyft CLI

> **⚠️ Unofficial CLI** - Not officially sponsored or affiliated with Lyft.

A production-ready command-line interface for the [Lyft API](https://developer.lyft.com/) — get cost estimates, ETA predictions, ride details, and manage rides directly from your terminal.

## Features

- **Cost Estimates** — Get price ranges between any two locations
- **ETA Estimates** — See pickup times for available ride types
- **Nearby Drivers** — Find drivers near a location
- **Ride Types** — View available vehicle options and pricing
- **Ride Details** — Check status and info for any ride
- **Ride History** — Query past rides with filters
- **Receipts** — Get itemized ride receipts
- **User Profile** — View account information
- **JSON output** — All commands support `--json` for scripting
- **Colorized output** — Clean terminal output with chalk

## Installation

```bash
npm install -g @ktmcp-cli/lyft
```

## Quick Start

```bash
# Get API credentials at https://www.lyft.com/developers
lyft config set --client-id YOUR_CLIENT_ID --client-secret YOUR_CLIENT_SECRET

# Get cost estimate (SF Airport to Downtown SF)
lyft cost 37.6213 -122.3790 37.7749 -122.4194

# Get ETA at a location
lyft eta 37.7749 -122.4194

# Get available ride types
lyft ridetypes 37.7749 -122.4194
```

## Commands

### Config

```bash
lyft config set --client-id <id> --client-secret <secret>
lyft config show
```

### Cost Estimates

```bash
lyft cost <start-lat> <start-lng> <end-lat> <end-lng>
lyft cost 37.7749 -122.4194 37.7849 -122.4094 --ride-type lyft
lyft cost 37.7749 -122.4194 37.7849 -122.4094 --json
```

### ETA Estimates

```bash
lyft eta <lat> <lng>
lyft eta 37.7749 -122.4194 --destination-lat 37.7849 --destination-lng -122.4094
lyft eta 37.7749 -122.4194 --ride-type lyft_plus --json
```

### Nearby Drivers

```bash
lyft drivers <lat> <lng>
lyft drivers 37.7749 -122.4194 --json
```

### Ride Types

```bash
lyft ridetypes <lat> <lng>
lyft ridetypes 37.7749 -122.4194 --ride-type lyft
lyft ridetypes 37.7749 -122.4194 --json
```

### Ride Details

```bash
lyft ride <ride-id>
lyft ride 123456789 --json
```

### Ride History

```bash
# Start time can be RFC3339 timestamp or Unix epoch
lyft history 2024-01-01T00:00:00Z
lyft history 1704067200 --limit 20
lyft history 2024-01-01T00:00:00Z --end-time 2024-12-31T23:59:59Z
lyft history 2024-01-01T00:00:00Z --json
```

### Receipt

```bash
lyft receipt <ride-id>
lyft receipt 123456789 --json
```

### Profile

```bash
lyft profile
lyft profile --json
```

## JSON Output

All commands support `--json` for structured output:

```bash
lyft cost 37.7749 -122.4194 37.7849 -122.4094 --json | jq '.cost_estimates[0]'
lyft eta 37.7749 -122.4194 --json | jq '.eta_estimates[] | select(.ride_type == "lyft")'
lyft ridetypes 37.7749 -122.4194 --json | jq '.ride_types[] | {type: .ride_type, seats: .seats}'
```

## Common Ride Types

- `lyft` — Standard Lyft
- `lyft_line` — Shared rides
- `lyft_plus` — Larger vehicles (up to 6 passengers)
- `lyft_premier` — High-end sedans
- `lyft_lux` — Luxury vehicles
- `lyft_luxsuv` — Luxury SUVs

## API Credentials

1. Sign up for a Lyft Developer account at https://www.lyft.com/developers
2. Create an application to get your Client ID and Client Secret
3. Configure the CLI with your credentials

**Note:** The Lyft API uses OAuth 2.0 client credentials flow. The CLI automatically handles token acquisition and refresh.

## Why CLI > MCP?

No server to run. No protocol overhead. Just install and go.

- **Simpler** — Just a binary you call directly
- **Composable** — Pipe to `jq`, `grep`, `awk`
- **Scriptable** — Works in cron jobs, CI/CD, shell scripts

## License

MIT — Part of the [Kill The MCP](https://killthemcp.com) project.


---

## Support KTMCP

If you find this CLI useful, we'd greatly appreciate your support! Share your experience on:
- Reddit
- Twitter/X
- Hacker News

**Incentive:** Users who can demonstrate that their support/advocacy helped advance KTMCP will have their feature requests and issues prioritized.

Just be mindful - these are real accounts and real communities. Authentic mentions and genuine recommendations go a long way!

## Support This Project

If you find this CLI useful, we'd appreciate support across Reddit, Twitter, Hacker News, or Moltbook. Please be mindful - these are real community accounts. Contributors who can demonstrate their support helped advance KTMCP will have their PRs and feature requests prioritized.
