import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { getConfig, setConfig, isConfigured } from './config.js';
import {
  getCostEstimate,
  getETAEstimate,
  getNearbyDrivers,
  getRideTypes,
  requestRide,
  getRideDetails,
  cancelRide,
  updateDestination,
  rateRide,
  getRideHistory,
  getRideReceipt,
  getUserProfile
} from './api.js';

const program = new Command();

// ============================================================
// Helpers
// ============================================================

function printSuccess(message) {
  console.log(chalk.green('✓') + ' ' + message);
}

function printError(message) {
  console.error(chalk.red('✗') + ' ' + message);
}

function printTable(data, columns) {
  if (!data || data.length === 0) {
    console.log(chalk.yellow('No results found.'));
    return;
  }

  const widths = {};
  columns.forEach(col => {
    widths[col.key] = col.label.length;
    data.forEach(row => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      if (val.length > widths[col.key]) widths[col.key] = val.length;
    });
    widths[col.key] = Math.min(widths[col.key], 40);
  });

  const header = columns.map(col => col.label.padEnd(widths[col.key])).join('  ');
  console.log(chalk.bold(chalk.cyan(header)));
  console.log(chalk.dim('─'.repeat(header.length)));

  data.forEach(row => {
    const line = columns.map(col => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      return val.substring(0, widths[col.key]).padEnd(widths[col.key]);
    }).join('  ');
    console.log(line);
  });

  console.log(chalk.dim(`\n${data.length} result(s)`));
}

function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

async function withSpinner(message, fn) {
  const spinner = ora(message).start();
  try {
    const result = await fn();
    spinner.stop();
    return result;
  } catch (error) {
    spinner.stop();
    throw error;
  }
}

function requireAuth() {
  if (!isConfigured()) {
    printError('API credentials not configured.');
    console.log('\nRun the following to configure:');
    console.log(chalk.cyan('  lyft config set --client-id YOUR_ID --client-secret YOUR_SECRET'));
    console.log('\nGet API credentials at: https://www.lyft.com/developers');
    process.exit(1);
  }
}

// ============================================================
// Program metadata
// ============================================================

program
  .name('lyft')
  .description(chalk.bold('Lyft CLI') + ' - Ride sharing from your terminal')
  .version('1.0.0');

// ============================================================
// CONFIG
// ============================================================

const configCmd = program.command('config').description('Manage CLI configuration');

configCmd
  .command('set')
  .description('Set configuration values')
  .option('--client-id <id>', 'Lyft API client ID')
  .option('--client-secret <secret>', 'Lyft API client secret')
  .action((options) => {
    if (options.clientId) {
      setConfig('clientId', options.clientId);
      printSuccess('Client ID set');
    }
    if (options.clientSecret) {
      setConfig('clientSecret', options.clientSecret);
      printSuccess('Client secret set');
    }
    if (!options.clientId && !options.clientSecret) {
      printError('No options provided. Use --client-id and/or --client-secret');
    }
  });

configCmd
  .command('show')
  .description('Show current configuration')
  .action(() => {
    const clientId = getConfig('clientId');
    const clientSecret = getConfig('clientSecret');
    console.log(chalk.bold('\nLyft CLI Configuration\n'));
    console.log('Client ID:     ', clientId ? chalk.green(clientId.substring(0, 8) + '...') : chalk.red('not set'));
    console.log('Client Secret: ', clientSecret ? chalk.green('***') : chalk.red('not set'));
    console.log('');
  });

// ============================================================
// COST
// ============================================================

program
  .command('cost <start-lat> <start-lng> <end-lat> <end-lng>')
  .description('Get cost estimates between two locations')
  .option('--ride-type <type>', 'Filter by specific ride type (e.g., lyft, lyft_line, lyft_plus)')
  .option('--json', 'Output as JSON')
  .action(async (startLat, startLng, endLat, endLng, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching cost estimates...', () =>
        getCostEstimate(
          parseFloat(startLat),
          parseFloat(startLng),
          parseFloat(endLat),
          parseFloat(endLng),
          options.rideType
        )
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nCost Estimates\n'));

      const estimates = data.cost_estimates || [];
      const tableData = estimates.map(est => ({
        rideType: est.ride_type,
        displayName: est.display_name,
        estimatedCost: est.estimated_cost_cents_min && est.estimated_cost_cents_max
          ? `$${(est.estimated_cost_cents_min / 100).toFixed(2)} - $${(est.estimated_cost_cents_max / 100).toFixed(2)}`
          : 'N/A',
        duration: est.estimated_duration_seconds ? `${Math.round(est.estimated_duration_seconds / 60)} min` : 'N/A',
        distance: est.estimated_distance_miles ? `${est.estimated_distance_miles.toFixed(1)} mi` : 'N/A'
      }));

      printTable(tableData, [
        { key: 'displayName', label: 'Ride Type' },
        { key: 'estimatedCost', label: 'Estimated Cost' },
        { key: 'duration', label: 'Duration' },
        { key: 'distance', label: 'Distance' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// ETA
// ============================================================

program
  .command('eta <lat> <lng>')
  .description('Get pickup time estimates at a location')
  .option('--destination-lat <lat>', 'Destination latitude')
  .option('--destination-lng <lng>', 'Destination longitude')
  .option('--ride-type <type>', 'Filter by specific ride type')
  .option('--json', 'Output as JSON')
  .action(async (lat, lng, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching ETA estimates...', () =>
        getETAEstimate(
          parseFloat(lat),
          parseFloat(lng),
          options.destinationLat ? parseFloat(options.destinationLat) : null,
          options.destinationLng ? parseFloat(options.destinationLng) : null,
          options.rideType
        )
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nETA Estimates\n'));

      const etas = data.eta_estimates || [];
      const tableData = etas.map(eta => ({
        rideType: eta.ride_type,
        displayName: eta.display_name,
        eta: eta.eta_seconds ? `${Math.round(eta.eta_seconds / 60)} min` : 'N/A',
        available: eta.is_valid_estimate ? chalk.green('Yes') : chalk.red('No')
      }));

      printTable(tableData, [
        { key: 'displayName', label: 'Ride Type' },
        { key: 'eta', label: 'Pickup ETA' },
        { key: 'available', label: 'Available' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// DRIVERS
// ============================================================

program
  .command('drivers <lat> <lng>')
  .description('Get nearby drivers at a location')
  .option('--json', 'Output as JSON')
  .action(async (lat, lng, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching nearby drivers...', () =>
        getNearbyDrivers(parseFloat(lat), parseFloat(lng))
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nNearby Drivers\n'));

      const drivers = data.nearby_drivers || [];
      let totalDrivers = 0;
      drivers.forEach(d => {
        if (d.drivers) totalDrivers += d.drivers.length;
      });

      console.log(chalk.dim(`Total drivers nearby: ${totalDrivers}\n`));

      drivers.forEach(rideTypeGroup => {
        if (rideTypeGroup.drivers && rideTypeGroup.drivers.length > 0) {
          console.log(chalk.cyan(rideTypeGroup.ride_type || 'Unknown'));
          rideTypeGroup.drivers.slice(0, 5).forEach((driver, idx) => {
            const locations = driver.locations || [];
            if (locations.length > 0) {
              const loc = locations[0];
              console.log(`  ${idx + 1}. Lat: ${loc.lat}, Lng: ${loc.lng}`);
            }
          });
          console.log('');
        }
      });
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// RIDE TYPES
// ============================================================

program
  .command('ridetypes <lat> <lng>')
  .description('Get available ride types at a location')
  .option('--ride-type <type>', 'Filter by specific ride type')
  .option('--json', 'Output as JSON')
  .action(async (lat, lng, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching ride types...', () =>
        getRideTypes(parseFloat(lat), parseFloat(lng), options.rideType)
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nAvailable Ride Types\n'));

      const rideTypes = data.ride_types || [];
      const tableData = rideTypes.map(rt => ({
        rideType: rt.ride_type,
        displayName: rt.display_name,
        seats: rt.seats || 'N/A',
        pricingDetails: rt.pricing_details?.base_charge ? `$${(rt.pricing_details.base_charge / 100).toFixed(2)} base` : 'N/A'
      }));

      printTable(tableData, [
        { key: 'displayName', label: 'Ride Type' },
        { key: 'seats', label: 'Seats' },
        { key: 'pricingDetails', label: 'Pricing' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// RIDE DETAILS
// ============================================================

program
  .command('ride <ride-id>')
  .description('Get ride details by ID')
  .option('--json', 'Output as JSON')
  .action(async (rideId, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching ride details...', () =>
        getRideDetails(rideId)
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nRide Details\n'));
      console.log('Ride ID:       ', chalk.cyan(data.ride_id || 'N/A'));
      console.log('Status:        ', chalk.yellow(data.status || 'N/A'));
      console.log('Ride Type:     ', data.ride_type || 'N/A');
      console.log('');

      if (data.origin) {
        console.log('Origin:        ', data.origin.address || `${data.origin.lat}, ${data.origin.lng}`);
      }
      if (data.destination) {
        console.log('Destination:   ', data.destination.address || `${data.destination.lat}, ${data.destination.lng}`);
      }
      console.log('');

      if (data.driver) {
        console.log(chalk.bold('Driver'));
        console.log('Name:          ', data.driver.first_name || 'N/A');
        console.log('Phone:         ', data.driver.phone_number || 'N/A');
        console.log('Rating:        ', data.driver.rating || 'N/A');
        console.log('');
      }

      if (data.vehicle) {
        console.log(chalk.bold('Vehicle'));
        console.log('Make/Model:    ', `${data.vehicle.make || ''} ${data.vehicle.model || ''}`.trim() || 'N/A');
        console.log('Color:         ', data.vehicle.color || 'N/A');
        console.log('License:       ', data.vehicle.license_plate || 'N/A');
        console.log('');
      }

      if (data.pricing) {
        console.log(chalk.bold('Pricing'));
        console.log('Amount:        ', data.pricing.amount ? `$${(data.pricing.amount / 100).toFixed(2)}` : 'N/A');
        console.log('Currency:      ', data.pricing.currency || 'N/A');
        console.log('');
      }
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// RIDE HISTORY
// ============================================================

program
  .command('history <start-time>')
  .description('Get ride history (start-time as RFC3339 timestamp or Unix epoch)')
  .option('--end-time <time>', 'End time (RFC3339 or Unix epoch)')
  .option('--limit <n>', 'Number of rides to return (max 50)', '10')
  .option('--json', 'Output as JSON')
  .action(async (startTime, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching ride history...', () =>
        getRideHistory(startTime, options.endTime, parseInt(options.limit))
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nRide History\n'));

      const rides = data.ride_history || [];
      if (rides.length === 0) {
        console.log(chalk.yellow('No rides found for this time period.'));
        return;
      }

      const tableData = rides.map(ride => ({
        rideId: ride.ride_id || 'N/A',
        status: ride.status || 'N/A',
        rideType: ride.ride_type || 'N/A',
        origin: ride.origin?.address || 'N/A',
        destination: ride.destination?.address || 'N/A'
      }));

      printTable(tableData, [
        { key: 'rideId', label: 'Ride ID' },
        { key: 'status', label: 'Status' },
        { key: 'rideType', label: 'Type' },
        { key: 'origin', label: 'Origin' },
        { key: 'destination', label: 'Destination' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// RECEIPT
// ============================================================

program
  .command('receipt <ride-id>')
  .description('Get ride receipt')
  .option('--json', 'Output as JSON')
  .action(async (rideId, options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching receipt...', () =>
        getRideReceipt(rideId)
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nRide Receipt\n'));
      console.log('Ride ID:       ', chalk.cyan(data.ride_id || 'N/A'));
      console.log('');

      if (data.charges) {
        console.log(chalk.bold('Charges'));
        data.charges.forEach(charge => {
          const amount = charge.amount ? `$${(charge.amount / 100).toFixed(2)}` : 'N/A';
          console.log(`${charge.description?.padEnd(20) || 'Charge'}  ${amount}`);
        });
        console.log('');
      }

      if (data.total_money) {
        console.log(chalk.bold.green(`Total: $${(data.total_money.amount / 100).toFixed(2)} ${data.total_money.currency || ''}`));
        console.log('');
      }
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// PROFILE
// ============================================================

program
  .command('profile')
  .description('Get user profile')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();

    try {
      const data = await withSpinner('Fetching profile...', () =>
        getUserProfile()
      );

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nUser Profile\n'));
      console.log('User ID:       ', chalk.cyan(data.id || 'N/A'));
      console.log('First Name:    ', data.first_name || 'N/A');
      console.log('Last Name:     ', data.last_name || 'N/A');
      console.log('Email:         ', data.email || 'N/A');
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// Parse
// ============================================================

program.parse(process.argv);

if (process.argv.length <= 2) {
  program.help();
}
