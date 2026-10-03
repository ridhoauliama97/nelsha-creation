# CRM & Customer Segments

## Purpose

Customer segmentation, campaign automation, and reminders to lift engagement and collection.

## Features Today

### Customer Segments
- Manual: an admin adds customers to a segment
- Auto: rule-based segments (High Spender, Frequent Buyer, Inactive, Credit Customer, Overdue)
- Rule config: spending threshold, frequency, last purchase, receivables status
- Segment membership tracked: source (manual/auto), matched_at

### Campaigns
- Create a campaign with an audience filter (segments)
- Process a campaign: generate a log per customer
- Campaign types: reminder, promo, follow-up
- Share an invoice via a WhatsApp link
- Direct WhatsApp delivery if the WhatsApp Gateway is active and a device is connected
- Cancel a campaign if needed

### Reminders
- Due-soon receivable reminder (3 days before the due date)
- Overdue receivable reminder
- Repeat order reminder for customers who have not bought in a while

## Database

- `customer_segments` — the segment master
- `customer_segment_memberships` — the customer ↔ segment pivot
- `customer_campaigns` — the campaign definition
- `customer_campaign_logs` — per-customer campaign tracking
- `crm_reminders` — the reminder definitions

## Pages and Routes

| Route | Purpose |
|-------|---------|
| `customer-segments.*` | Segment CRUD |
| `crm-campaigns.*` | Campaign CRUD + process/cancel |
| `crm-reminders.index` | The reminder list |

## Permissions

| Permission | What it is for |
|-----------|-----------|
| `customer-segments-access` | View segments |
| `customer-segments-create` | Create a segment |
| `customer-segments-update` | Edit a segment |
| `customer-segments-delete` | Delete a segment |
| `crm-campaigns-access` | View campaigns |
| `crm-campaigns-create` | Create a campaign |
| `crm-campaigns-update` | Edit, process, or cancel a campaign |
| `crm-campaigns-delete` | Delete a campaign |
| `crm-reminders-access` | View reminders |

## Campaign Flow

1. Create a segment (manual/auto)
2. Create a campaign → pick the audience filter
3. Process the campaign → the system generates a log per customer
4. Choose delivery: direct WhatsApp, a `wa.me` link, or manual follow-up
5. Processing the campaign sends directly if the service is available; otherwise the log can be handled manually
6. Mark sent/skip per log according to the delivery result
