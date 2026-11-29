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
    const text = 'Call our offices at +1 (555) 234-5678 or 800-555-0199 for inquiries.';
    const phones = extractPhoneNumbers(text);
    assert.ok(phones.length >= 1);
    assert.ok(phones.some(p => p.includes('234') || p.includes('0199')));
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
