import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl, extractEmails, extractPhoneNumbers, extractSocialLinks, findContactSubpages } from '../src/enricher.js';

describe('Website Contact & Social Enricher Tests', () => {
  it('should block unsafe SSRF target URLs', () => {
    assert.equal(isSafeUrl('http://127.0.0.1/admin'), false);
    assert.equal(isSafeUrl('http://localhost:8080/'), false);
    assert.equal(isSafeUrl('http://192.168.1.1/router'), false);
    assert.equal(isSafeUrl('http://10.0.0.1/secret'), false);
    assert.equal(isSafeUrl('http://172.16.0.5/'), false);
    assert.equal(isSafeUrl('https://example.com/'), true);
    assert.equal(isSafeUrl('https://stripe.com'), true);
  });

  it('should extract valid emails and discard image extensions or spam', () => {
    const text = `
      Please reach out to support@acme-corp.com or sales@acme-corp.com.
      Do not contact test@example.com.
      Also ignore banner@2x.png and logo@3x.webp.
    `;

    const emails = extractEmails(text);
    assert.ok(emails.includes('support@acme-corp.com'));
    assert.ok(emails.includes('sales@acme-corp.com'));
    assert.ok(!emails.some(e => e.includes('.png') || e.includes('.webp')));
    assert.ok(!emails.includes('test@example.com'));
  });

  it('should extract valid phone numbers', () => {
    const html = '<a href="tel:+1%20555%20234%205678">Call</a><script>var id = 1764561234;</script> order 800-555-0199';
    assert.deepEqual(extractPhoneNumbers(html), ['+1 555 234 5678']);
  });

  it('should extract company social links', () => {
    const html = `
      <footer>
        <a href="https://www.linkedin.com/company/acme-software">LinkedIn</a>
        <a href="https://twitter.com/acmesoftware">Twitter</a>
        <a href="https://instagram.com/acme_official">Instagram</a>
        <a href="https://github.com/acme-org">GitHub</a>
      </footer>
    `;

    const socials = extractSocialLinks(html);
    assert.equal(socials.linkedin, 'https://www.linkedin.com/company/acme-software');
    assert.equal(socials.twitter, 'https://twitter.com/acmesoftware');
    assert.equal(socials.instagram, 'https://instagram.com/acme_official');
    assert.equal(socials.github, 'https://github.com/acme-org');
  });

  it('should discover contact and about subpages', () => {
    const html = `
      <nav>
        <a href="/about-us">About</a>
        <a href="/contact">Contact</a>
        <a href="https://external.com/blog">Blog</a>
      </nav>
    `;

    const subpages = findContactSubpages(html, 'https://acme.com');
    assert.ok(subpages.includes('https://acme.com/about-us'));
    assert.ok(subpages.includes('https://acme.com/contact'));
    assert.ok(!subpages.some(p => p.includes('external.com')));
  });
});

describe('Email accuracy (cases found on real sites, 30 Nov 2026)', () => {
  it('ignores demo text in scripts, escape leftovers, social handles and form samples', () => {
    const html = `
      <meta name="fediverse:creator" content="@django@fosstodon.org" />
      <script>var t = {"email-address-us":"jane.diaz@stripe.com","err":"at \\u003cSalesEmail\\u003esales@acme.io\\u003c/SalesEmail"};</script>
      <input placeholder="jane@acme.io"> <!-- old@acme.io -->
      <p>Follow @team@mastodon.social or write to you@company.com</p>`;
    assert.deepEqual(extractEmails(html), []);
  });

  it('keeps addresses from email links, structured data and visible text', () => {
    const html = `
      <a href="mailto:Hello@acme.io?subject=Hi">Email us</a>
      <script type="application/ld+json">{"@type":"Organization","email":"press@acme.io"}</script>
      <p>Support: support&#64;acme.io</p>`;
    assert.deepEqual(extractEmails(html).sort(), ['hello@acme.io', 'press@acme.io', 'support@acme.io']);
  });
});
