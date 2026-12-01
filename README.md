# Website Published Contacts Reader

Read the contact details a website publishes on its home, contact and about pages: general email addresses, phone links and social links.

It returns what the source sends at the time of the run. If a source cannot be read, you get an error instead. No example data is substituted.

## What you get

| Field | What it is |
| --- | --- |
| `emails`, `primaryEmail` | General addresses such as info@ or sales@ by default |
| `personalEmailsLeftOut` | How many other addresses were found and left out |
| `phoneNumbers` | Only numbers the site marks as phone links (up to 5) |
| `socialLinks` | Links from the page itself or the site's company data |
| `pagesVisited` | The pages that were read |

## How to use it

1. Paste websites you have a lawful reason to check, one per line.
2. Leave **Include personal addresses** off unless you have a lawful reason to collect them.
3. Start the run, then open the **Output** tab.

## Input

| Field | What it does |
| --- | --- |
| `websiteUrls` | Website addresses or domains, one per line |
| `deepContactPageCrawl` | Also read up to two contact or about pages (on by default) |
| `maxWebsites` | Most websites per run |
| `includePersonalEmails` | Also return other addresses and personal profile links (off by default) |

## Input example

```json
{
  "websiteUrls": [
    "python.org",
    "fsf.org"
  ]
}
```

## Output example

One row from a test run on 1 December 2026. Long text and lists are shortened here with `…`.

```json
{
  "success": true,
  "domain": "stripe.com",
  "websiteUrl": "https://stripe.com",
  "primaryEmail": "sales@stripe.com",
  "emails": [
    "sales@stripe.com"
  ],
  "personalEmailsLeftOut": 0,
  "primaryPhone": null,
  "phoneNumbers": [],
  "socialLinks": {
    "linkedin": "https://www.linkedin.com/company/stripe",
    "twitter": "https://twitter.com/stripe",
    "instagram": "https://www.instagram.com/stripehq",
    "facebook": "https://www.facebook.com/StripeHQ",
    "youtube": "https://youtube.com/@stripe",
    "github": "https://github.com/stripe"
  },
  "pagesVisited": [
    "https://stripe.com",
    "https://stripe.com/contact/sales",
    "https://stripe.com/support-plans"
  ],
  "extractedAt": "2026-12-01T07:04:03.029Z"
}
```

## Limits

- Nothing is verified: an address may not work, and a social link may belong to someone else.
- A shared mailbox with an unusual name can be left out as if it were personal, and the general-address check can be wrong.
- It reads at most three pages and does not run page scripts.
- It obeys the site's robots.txt.
- A website that cannot be read is named in the run log and gets no row.

## Rules and privacy

- Results can include personal data. You must have a lawful reason to use it and follow privacy and anti-spam laws. Do not send unwanted bulk messages.
- Check each website's terms.

## FAQ

**Why are there no emails?**
The pages read may not publish any, may use a contact form, or may publish only addresses that were left out.

**Does it guess addresses?**
No. Only addresses found on the pages are returned.

**Does it check that emails work?**
No.
