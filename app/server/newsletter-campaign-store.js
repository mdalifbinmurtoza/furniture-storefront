import { createHash, createHmac } from "node:crypto";

export function newsletterCampaignOperations(db, transact) {
  function campaignSummary(id) {
    return db.prepare(`
      SELECT campaigns.id, campaigns.subject, COUNT(recipients.email) AS total,
        COUNT(CASE WHEN recipients.state = 'sent' THEN 1 END) AS sent,
        COUNT(CASE WHEN recipients.state = 'failed' THEN 1 END) AS failed,
        COUNT(CASE WHEN recipients.state = 'skipped' THEN 1 END) AS skipped
      FROM newsletter_campaigns AS campaigns
      LEFT JOIN newsletter_campaign_recipients AS recipients ON recipients.campaign_id = campaigns.id
      WHERE campaigns.id = ? GROUP BY campaigns.id
    `).get(id) ?? null;
  }

  function activeCampaign() {
    const active = db.prepare(`
      SELECT campaigns.id FROM newsletter_campaigns AS campaigns
      WHERE EXISTS (
        SELECT 1 FROM newsletter_campaign_recipients
        WHERE campaign_id = campaigns.id AND state IN ('pending', 'sending')
      ) ORDER BY campaigns.created_at DESC, campaigns.id DESC LIMIT 1
    `).get();
    return active ? campaignSummary(active.id) : null;
  }

  return {
    createNewsletterCampaign({ id, subject, message, addresses }) {
      return transact(() => {
        const existing = campaignSummary(id);
        if (existing) return { campaign: existing };
        const active = activeCampaign();
        if (active) return { campaign: active, alreadySending: true };
        db.prepare("INSERT INTO newsletter_campaigns VALUES (?, ?, ?, ?)").run(id, subject, message, new Date().toISOString());
        db.prepare(`
          INSERT INTO newsletter_campaign_recipients (campaign_id, email, subscription_hash)
          SELECT ?, email, unsubscribe_hash FROM newsletter_subscribers
          WHERE ? = 1 OR email IN (SELECT value FROM json_each(?))
        `).run(id, Number(addresses === null), JSON.stringify(addresses ?? []));
        const campaign = campaignSummary(id);
        if (campaign.total) return { campaign };
        db.prepare("DELETE FROM newsletter_campaigns WHERE id = ?").run(id);
        return { campaign: null };
      });
    },
    latestNewsletterCampaign() {
      const active = activeCampaign();
      if (active) return active;
      const campaign = db.prepare("SELECT id FROM newsletter_campaigns ORDER BY created_at DESC, id DESC LIMIT 1").get();
      return campaign ? campaignSummary(campaign.id) : null;
    },
    claimNewsletterRecipient(id) {
      return transact(() => {
        // Never retry an abandoned SMTP attempt automatically. The provider may have accepted it before a disconnect.
        db.prepare(`
          UPDATE newsletter_campaign_recipients SET state = 'failed'
          WHERE campaign_id = ? AND state = 'sending' AND started_at < ?
        `).run(id, new Date(Date.now() - 120_000).toISOString());
        if (db.prepare("SELECT 1 FROM newsletter_campaign_recipients WHERE campaign_id = ? AND state = 'sending'").get(id)) {
          return { campaign: campaignSummary(id), recipient: null };
        }
        db.prepare(`
          UPDATE newsletter_campaign_recipients AS recipients SET state = 'skipped'
          WHERE campaign_id = ? AND state = 'pending' AND NOT EXISTS (
            SELECT 1 FROM newsletter_subscribers WHERE unsubscribe_hash = recipients.subscription_hash
          )
        `).run(id);
        const recipient = db.prepare(`
          SELECT recipients.email, recipients.subscription_hash, campaigns.subject, campaigns.message
          FROM newsletter_campaign_recipients AS recipients
          JOIN newsletter_campaigns AS campaigns ON campaigns.id = recipients.campaign_id
          WHERE recipients.campaign_id = ? AND recipients.state = 'pending'
          ORDER BY recipients.email LIMIT 1
        `).get(id);
        if (!recipient) return { campaign: campaignSummary(id), recipient: null };
        db.prepare(`
          UPDATE newsletter_campaign_recipients SET state = 'sending', started_at = ?
          WHERE campaign_id = ? AND email = ?
        `).run(new Date().toISOString(), id, recipient.email);
        const token = createHmac("sha256", recipient.subscription_hash).update("newsletter-unsubscribe").digest("hex");
        const tokenHash = createHash("sha256").update(token).digest("hex");
        db.prepare("INSERT OR IGNORE INTO newsletter_unsubscribe_links VALUES (?, ?)").run(tokenHash, recipient.subscription_hash);
        return { recipient: { email: recipient.email, subject: recipient.subject, message: recipient.message, token } };
      });
    },
    finishNewsletterRecipient(id, email, success) {
      db.prepare(`
        UPDATE newsletter_campaign_recipients SET state = ?
        WHERE campaign_id = ? AND email = ? AND state = 'sending'
      `).run(success ? "sent" : "failed", id, email);
      return campaignSummary(id);
    },
  };
}
