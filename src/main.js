/**
 * Website Contact & Social Enricher
 * Apify Actor Main Entrypoint
 */
import { Actor } from 'apify';
import { enrichWebsite } from './enricher.js';

await Actor.init();

try {
  const input = (await Actor.getInput()) || {};
  const {
    websiteUrls = ['https://stripe.com'],
    deepContactPageCrawl = true,
    maxWebsites = 50,
    includePersonalEmails = false,
  } = input;

  const rawTargets = Array.isArray(websiteUrls) ? websiteUrls : [websiteUrls].filter(Boolean);
  const targets = [...new Set(rawTargets)].map((t) => String(t).trim()).filter(Boolean);

  if (targets.length === 0) {
    console.log('No valid website URLs provided in input.');
    await Actor.exit();
  }

  console.log(`Starting Website Contact & Social Enricher for ${targets.length} target(s)...`);
  console.log(`Deep Contact Crawl: ${deepContactPageCrawl} | Max Websites: ${maxWebsites}`);

  // Restart safety
  const kvStore = await Actor.openKeyValueStore();
  const stateKey = 'STATE_PROCESSED_WEBSITES';
  const processedWebsites = new Set((await kvStore.getValue(stateKey)) || []);

  // After a restart, sites finished earlier still count towards "maxWebsites".
  let totalEnrichedPushed = processedWebsites.size;

  const failures = [];

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    if (totalEnrichedPushed >= maxWebsites) break;
    if (processedWebsites.has(target)) {
      console.log(`[${i + 1}/${targets.length}] Skipping previously completed website: "${target}"`);
      continue;
    }

    console.log(`\n[${i + 1}/${targets.length}] Enriching website: "${target}"...`);
    const result = await enrichWebsite(target, {
      includePersonalEmails,
      deepContactPageCrawl,
    });

    if (!result.success) {
      console.warn(`Failed: ${target}: ${result.error}`);
      failures.push(`${target}: ${result.error}`);
      continue; // not marked as done, so a later run can try again
    }

    if (result.success) {
      console.log(`✓ Enriched ${result.domain}: Found ${result.emails.length} email(s), ${result.phoneNumbers.length} phone(s).`);

      // Spending limit guard
      try {
        const chargingManager = Actor.getChargingManager();
        if (chargingManager && typeof chargingManager.calculateMaxEventChargeCountWithinLimit === 'function') {
          const canCharge = chargingManager.calculateMaxEventChargeCountWithinLimit('enriched-domain');
          if (canCharge < 1) {
            console.warn('Reached maximum spending limit. Stopping further processing.');
            break;
          }
        }
      } catch {
        // Local runs
      }

      await Actor.pushData(result, 'enriched-domain');
      totalEnrichedPushed++;
    } else {
      console.log(`Skipped ${target}: ${result.error}`);
    }

    processedWebsites.add(target);
    await kvStore.setValue(stateKey, Array.from(processedWebsites));
  }

  // Nothing real was retrieved: end as failed so nobody mistakes it for success.
  if (totalEnrichedPushed === 0 && failures.length > 0) {
    await Actor.fail(`Nothing could be extracted. ${failures[0]}`);
  }

  console.log(`\n======================================================`);
  console.log(`Website Contact Enrichment completed successfully!`);
  console.log(`Total Enriched Domains Pushed: ${totalEnrichedPushed}`);
  console.log(`======================================================`);
} catch (err) {
  console.error('Fatal error during execution:', err);
  await Actor.fail(`Run failed: ${err.message}`);
} finally {
  await Actor.exit();
}
