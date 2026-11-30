# Website Published Contacts Reader

Reads emails, phone links and social links that a website publishes on its home, contact and about pages.

It returns what the source sends at the time of the run. If the source cannot be read, you get an error. No example data is substituted.

## What you get

One row per website: emails from mail links, structured company data and visible text; phone numbers from phone links; social media links; and the pages read.

## Limits

- Nothing is verified: an address may not work, and a social link may not belong to the company.
- It reads at most the home page and two more pages, without running scripts.
- It obeys the site's robots.txt.
- Results can include personal data. You must have a lawful reason to use it and follow privacy and anti-spam laws. Do not send unwanted bulk messages.
- Check each website's terms.

## Input

| Field | Meaning |
|---|---|
| `websiteUrls` | Website links or domains. |
| `deepContactPageCrawl` | Also read up to two contact or about pages. |
| `maxWebsites` | Most websites per run. |

## Status

Not yet published on Apify Store. No price is set.
