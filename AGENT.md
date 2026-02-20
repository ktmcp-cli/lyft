# Lyft CLI - Agent Instructions

This is a production-ready CLI for the Lyft API. Use it to get ride cost estimates, ETAs, and manage rides from the terminal.

## Installation

```bash
npm install -g @ktmcp-cli/lyft
```

## Configuration

Before using the CLI, configure API credentials:

```bash
lyft config set --client-id YOUR_CLIENT_ID --client-secret YOUR_CLIENT_SECRET
```

Get credentials at: https://www.lyft.com/developers

## Common Commands

### Get Cost Estimate
```bash
lyft cost <start-lat> <start-lng> <end-lat> <end-lng>
lyft cost 37.7749 -122.4194 37.7849 -122.4094 --json
```

### Get ETA
```bash
lyft eta <lat> <lng>
lyft eta 37.7749 -122.4194 --json
```

### Get Nearby Drivers
```bash
lyft drivers <lat> <lng>
```

### Get Available Ride Types
```bash
lyft ridetypes <lat> <lng>
```

### Get Ride Details
```bash
lyft ride <ride-id>
```

### Get Ride History
```bash
# Start time as RFC3339 or Unix timestamp
lyft history 2024-01-01T00:00:00Z --limit 20
```

### Get Receipt
```bash
lyft receipt <ride-id>
```

### Get User Profile
```bash
lyft profile
```

## Output Formats

All commands support `--json` flag for structured output:
```bash
lyft cost 37.7749 -122.4194 37.7849 -122.4094 --json
```

## Common Ride Types

- `lyft` - Standard Lyft
- `lyft_line` - Shared rides
- `lyft_plus` - Larger vehicles (up to 6)
- `lyft_premier` - High-end sedans
- `lyft_lux` - Luxury vehicles
- `lyft_luxsuv` - Luxury SUVs

## Tips

1. Use `--json` flag with `jq` for filtering:
   ```bash
   lyft cost 37.7749 -122.4194 37.7849 -122.4094 --json | jq '.cost_estimates[0]'
   ```

2. Filter by ride type when you need specific estimates:
   ```bash
   lyft cost 37.7749 -122.4194 37.7849 -122.4094 --ride-type lyft_plus
   ```

3. Check config with:
   ```bash
   lyft config show
   ```

## Authentication

The CLI uses OAuth 2.0 client credentials flow. Tokens are automatically acquired and cached. No manual token management needed.
