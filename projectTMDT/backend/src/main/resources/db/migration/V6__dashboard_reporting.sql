CREATE SCHEMA reporting;
REVOKE ALL ON SCHEMA reporting FROM PUBLIC;

ALTER TABLE subscription_event ADD COLUMN old_plan_version_id uuid REFERENCES plan_version;

CREATE TABLE campaign_spend (
    campaign_id uuid NOT NULL REFERENCES campaign,
    spend_on date NOT NULL,
    amount_vnd bigint NOT NULL CHECK (amount_vnd >= 0),
    PRIMARY KEY (campaign_id, spend_on)
);

CREATE TABLE payment_refund (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id uuid NOT NULL REFERENCES payment_attempt,
    merchant_ref text NOT NULL UNIQUE,
    provider_ref text,
    amount_vnd bigint NOT NULL CHECK (amount_vnd > 0),
    shipping_vnd bigint NOT NULL DEFAULT 0 CHECK (shipping_vnd BETWEEN 0 AND amount_vnd),
    status text NOT NULL CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
    requested_at timestamptz NOT NULL DEFAULT now(),
    confirmed_at timestamptz,
    reason_code text,
    CHECK (status <> 'SUCCEEDED' OR confirmed_at IS NOT NULL)
);
CREATE INDEX payment_refund_attempt_idx ON payment_refund (attempt_id, confirmed_at);
CREATE INDEX period_payment_report_idx ON period_payment (applied_at, period_id);
CREATE INDEX payment_attempt_report_idx ON payment_attempt (created_at);
CREATE INDEX web_event_report_idx ON web_event (occurred_at);
CREATE INDEX audit_log_report_idx ON audit_log (action, occurred_at);

CREATE VIEW reporting.v_report_plans AS SELECT id AS plan_id, name FROM plan WHERE active;

CREATE VIEW reporting.v_dashboard_subscriptions AS
SELECT s.id AS subscription_id, p.id AS plan_id, p.name AS plan_name, pv.cycle,
       CASE WHEN s.cancel_requested_at IS NOT NULL AND s.cancelled_at IS NULL
            THEN 'CANCEL_REQUESTED' ELSE s.status END AS status,
       s.activated_at, s.next_delivery_on, s.next_cutoff_at, s.paused_until, s.cancel_requested_at,
       s.cancelled_at, s.cancel_reason, COALESCE(c.utm_source, 'Direct/Unattributed') AS source,
       (SELECT count(*) FROM subscription_period sp JOIN period_payment pp ON pp.period_id = sp.id
        WHERE sp.subscription_id = s.id) AS paid_period_count
FROM subscription s JOIN plan_version pv ON pv.id = s.plan_version_id JOIN plan p ON p.id = pv.plan_id
LEFT JOIN customer_acquisition ca ON ca.customer_id = s.customer_id LEFT JOIN campaign c ON c.id = ca.campaign_id;

CREATE VIEW reporting.v_dashboard_orders AS
SELECT o.id AS order_id, o.order_no, sp.subscription_id, sp.id AS period_id, sp.sequence_no, sp.kind,
       pp.applied_at, sp.total_vnd, sp.box_vnd, sp.addons_vnd, sp.discount_vnd, sp.shipping_vnd,
       o.status, o.promised_delivery_on, o.delivered_at, pv.plan_id, p.name AS plan_name, pv.cycle,
       COALESCE(c.utm_source, 'Direct/Unattributed') AS source, d.document_no,
       sp.kind = 'RENEWAL' AND paid.attempt_no > 1 AND EXISTS (
           SELECT 1 FROM payment_attempt first
           WHERE first.period_id = sp.id AND first.auto_slot = 'D0' AND first.status = 'FAILED'
       ) AS recovered
FROM delivery_order o JOIN period_payment pp ON pp.period_id = o.period_id
JOIN payment_attempt paid ON paid.id = pp.attempt_id
JOIN subscription_period sp ON sp.id = o.period_id JOIN subscription s ON s.id = sp.subscription_id
JOIN plan_version pv ON pv.id = sp.plan_version_id JOIN plan p ON p.id = pv.plan_id
LEFT JOIN customer_acquisition ca ON ca.customer_id = s.customer_id LEFT JOIN campaign c ON c.id = ca.campaign_id
LEFT JOIN invoice_document d ON d.order_id = o.id;

CREATE VIEW reporting.v_subscription_periods AS
SELECT p.id AS period_id, p.subscription_id, p.sequence_no, p.kind, p.status, p.scheduled_delivery_on, p.skip_reason,
       p.d0_at, p.next_action_at, p.past_due_until, p.box_vnd, p.addons_vnd, p.shipping_vnd, p.discount_vnd, p.total_vnd,
       pv.plan_id, pl.name AS plan_name, pv.cycle, pp.attempt_id AS applied_attempt_id, o.id AS order_id, o.order_no
FROM subscription_period p JOIN plan_version pv ON pv.id = p.plan_version_id JOIN plan pl ON pl.id = pv.plan_id
LEFT JOIN period_payment pp ON pp.period_id = p.id LEFT JOIN delivery_order o ON o.period_id = p.id;

CREATE VIEW reporting.v_payment_attempts AS
SELECT a.id AS attempt_id, a.period_id, p.subscription_id, p.sequence_no, a.attempt_no, a.trigger, a.auto_slot,
       a.status, a.failure_code, a.review_state, a.expected_amount_vnd, COALESCE(a.started_at, a.created_at) AS started_at,
       a.resolved_at, p.kind, pv.plan_id, pv.cycle, COALESCE(c.utm_source, 'Direct/Unattributed') AS source
FROM payment_attempt a JOIN subscription_period p ON p.id = a.period_id
JOIN subscription s ON s.id = p.subscription_id JOIN plan_version pv ON pv.id = p.plan_version_id
LEFT JOIN customer_acquisition ca ON ca.customer_id = s.customer_id LEFT JOIN campaign c ON c.id = ca.campaign_id;

CREATE VIEW reporting.v_order_items AS
SELECT o.id AS order_id, i.sku_id, i.sku_name_snapshot AS name, i.kind, i.quantity, i.weight_grams, i.unit_price_vnd
FROM delivery_order o JOIN period_item i ON i.period_id = o.period_id;

-- Status/plan intervals reconstruct historical snapshots even after a plan or status changes.
CREATE VIEW reporting.v_subscription_state AS
WITH events AS (
    SELECT DISTINCT ON (e.subscription_id, e.effective_at)
           e.subscription_id, e.effective_at, e.status_after, e.new_plan_version_id
    FROM subscription_event e
    WHERE e.phase = 'APPLIED' AND e.status_after IS NOT NULL AND e.new_plan_version_id IS NOT NULL
    ORDER BY e.subscription_id, e.effective_at, e.id DESC
), intervals AS (
    SELECT *, lead(effective_at) OVER (PARTITION BY subscription_id ORDER BY effective_at) AS until_at
    FROM events
)
SELECT e.subscription_id, e.effective_at, e.until_at, e.status_after AS status,
       p.id AS plan_id, pv.id AS plan_version_id, pv.cycle, pv.recurring_price_vnd, s.source,
       s.cancelled_at, s.cancel_reason
FROM intervals e JOIN reporting.v_dashboard_subscriptions s USING (subscription_id)
JOIN plan_version pv ON pv.id = e.new_plan_version_id JOIN plan p ON p.id = pv.plan_id
WHERE s.activated_at <= e.effective_at;

CREATE VIEW reporting.v_subscription_daily AS
SELECT day::date AS snapshot_on, s.subscription_id, s.plan_version_id, s.plan_id, s.cycle, s.status,
       s.recurring_price_vnd, s.source
FROM reporting.v_subscription_state s
CROSS JOIN LATERAL generate_series(
    date_trunc('day', s.effective_at AT TIME ZONE 'Asia/Ho_Chi_Minh'),
    LEAST(date_trunc('day', s.until_at AT TIME ZONE 'Asia/Ho_Chi_Minh'), date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh')),
    interval '1 day'
) day
WHERE s.until_at IS NULL OR s.until_at >= (day + interval '1 day') AT TIME ZONE 'Asia/Ho_Chi_Minh';

CREATE VIEW reporting.v_plan_transitions AS
SELECT e.id AS event_id, e.subscription_id, e.effective_at, old.id AS from_plan_version_id, new.id AS to_plan_version_id,
       concat(old_plan.name, ' · ', old.cycle, ' · v', old.version_no) AS from_label,
       concat(new_plan.name, ' · ', new.cycle, ' · v', new.version_no) AS to_label,
       new.cycle, new.plan_id, s.source
FROM subscription_event e JOIN plan_version old ON old.id = e.old_plan_version_id
JOIN plan_version new ON new.id = e.new_plan_version_id JOIN plan old_plan ON old_plan.id = old.plan_id
JOIN plan new_plan ON new_plan.id = new.plan_id JOIN reporting.v_dashboard_subscriptions s USING (subscription_id)
WHERE e.phase = 'APPLIED' AND old.id <> new.id AND s.activated_at IS NOT NULL;

CREATE VIEW reporting.v_period_churn_observation AS
WITH paid AS (
    SELECT p.id, p.subscription_id, p.sequence_no, p.next_cutoff_at_on_payment, pp.applied_at, pv.cycle, pv.plan_id,
           row_number() OVER history AS paid_period_no,
           lead(p.sequence_no) OVER history AS next_paid_sequence,
           lead(pp.applied_at) OVER history AS next_paid_at
    FROM subscription_period p JOIN period_payment pp ON pp.period_id = p.id
    JOIN plan_version pv ON pv.id = p.plan_version_id
    WINDOW history AS (PARTITION BY p.subscription_id ORDER BY pp.applied_at, p.id)
)
SELECT paid.*, s.source, s.cancelled_at, s.cancel_reason, s.cancel_requested_at,
       following.id AS next_period_id, following.d0_at, following.past_due_at, following.past_due_until,
       reviews.review_opened_at, reviews.latest_review_resolution, reviews.review_pending_since
FROM paid JOIN reporting.v_dashboard_subscriptions s USING (subscription_id)
LEFT JOIN LATERAL (
    SELECT sp.id, sp.d0_at, sp.past_due_at, sp.past_due_until FROM subscription_period sp
    WHERE sp.subscription_id = paid.subscription_id AND sp.sequence_no > paid.sequence_no
      AND sp.sequence_no <= COALESCE(paid.next_paid_sequence, sp.sequence_no)
      AND (sp.d0_at IS NOT NULL OR sp.status IN ('WAITING_STOCK', 'NEEDS_REVIEW', 'VERIFYING'))
    ORDER BY sp.sequence_no LIMIT 1
) following ON true
LEFT JOIN LATERAL (
    SELECT min(a.review_opened_at) AS review_opened_at,
           max(a.review_resolved_at) AS latest_review_resolution,
           min(a.review_opened_at) FILTER (WHERE a.review_state IN ('PENDING','REFUND_PENDING')) AS review_pending_since
    FROM payment_attempt a WHERE a.period_id = following.id
) reviews ON true;

CREATE VIEW reporting.v_campaign_cohort AS
WITH entries AS (
    SELECT ca.customer_id, date_trunc('month', ca.acquired_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS month,
           COALESCE(c.utm_source, 'Direct/Unattributed') AS source, c.utm_medium AS medium,
           c.utm_campaign AS campaign, ca.campaign_id, ca.acquired_at,
           pv.cycle, pv.plan_id
    FROM customer_acquisition ca LEFT JOIN campaign c ON c.id = ca.campaign_id
    JOIN delivery_order first ON first.id = ca.first_order_id JOIN subscription_period p ON p.id = first.period_id
    JOIN plan_version pv ON pv.id = p.plan_version_id
)
SELECT e.month, e.source, e.medium, e.campaign, e.campaign_id, e.acquired_at, e.cycle, e.plan_id,
       e.acquired_at + interval '2160 hours' AS observation_until, value.net_vnd, value.shipping_net_vnd
FROM entries e
CROSS JOIN LATERAL (
    SELECT COALESCE(sum(p.box_vnd + p.addons_vnd - p.discount_vnd - r.merchandise), 0) AS net_vnd,
           COALESCE(sum(p.shipping_vnd - r.shipping), 0) AS shipping_net_vnd
    FROM subscription s JOIN subscription_period p ON p.subscription_id = s.id
    JOIN period_payment pp ON pp.period_id = p.id
    CROSS JOIN LATERAL (
        SELECT COALESCE(sum(amount_vnd - shipping_vnd), 0) AS merchandise, COALESCE(sum(shipping_vnd), 0) AS shipping
        FROM payment_refund WHERE attempt_id = pp.attempt_id AND status = 'SUCCEEDED'
          AND confirmed_at >= e.acquired_at AND confirmed_at < e.acquired_at + interval '2160 hours'
    ) r
    WHERE s.customer_id = e.customer_id AND pp.applied_at >= e.acquired_at
      AND pp.applied_at < e.acquired_at + interval '2160 hours'
) value;

CREATE VIEW reporting.v_campaign_spend AS
SELECT sp.spend_on, sp.amount_vnd, c.id AS campaign_id, c.utm_source AS source, c.utm_medium AS medium, c.utm_campaign AS campaign
FROM campaign_spend sp JOIN campaign c ON c.id = sp.campaign_id;

CREATE VIEW reporting.v_traffic_funnel AS
SELECT e.browser_session_id, e.occurred_at, e.event_type, e.payload->>'path' AS path,
       NULLIF(e.payload->>'utmSource', '') AS source, NULLIF(e.payload->>'utmMedium', '') AS medium,
       NULLIF(e.payload->>'utmCampaign', '') AS campaign, e.payload->>'deviceType' AS device_type,
       COALESCE(o.plan_id, p.id) AS plan_id, o.cycle
FROM web_event e LEFT JOIN reporting.v_dashboard_orders o ON o.order_id = e.order_id
LEFT JOIN plan p ON p.slug = e.payload->>'planSlug' WHERE e.browser_session_id IS NOT NULL;

CREATE VIEW reporting.v_sku_demand AS
SELECT m.sku_id, m.created_at, -m.delta_qty AS quantity, o.plan_id, o.cycle, o.source
FROM inventory_movement m JOIN reporting.v_dashboard_orders o ON o.order_id = m.order_id;

CREATE VIEW reporting.v_sku_stock AS
SELECT s.id AS sku_id, s.code, s.name, i.on_hand_qty - i.reserved_qty AS available_qty
FROM catalog_sku s JOIN inventory i ON i.sku_id = s.id;

CREATE VIEW reporting.v_security_alerts AS
WITH auth_keys AS (
    SELECT a.id, a.occurred_at, a.success, scope.kind, scope.key
    FROM auth_event a CROSS JOIN LATERAL (VALUES ('LOGIN_IP', a.client_ip), ('LOGIN_ACCOUNT', a.principal_key)) scope(kind, key)
), login_alerts AS (
    SELECT a.kind, a.occurred_at, count(*) AS event_count
    FROM auth_keys a JOIN auth_keys prior ON prior.kind = a.kind AND prior.key = a.key
      AND (prior.occurred_at, prior.id) <= (a.occurred_at, a.id)
      AND prior.occurred_at >= a.occurred_at - interval '15 minutes'
      AND NOT prior.success
      AND NOT EXISTS (
          SELECT 1 FROM auth_keys ok WHERE ok.kind = a.kind AND ok.key = a.key AND ok.success
            AND (ok.occurred_at, ok.id) > (prior.occurred_at, prior.id)
            AND (ok.occurred_at, ok.id) <= (a.occurred_at, a.id)
      )
    WHERE NOT a.success GROUP BY a.id, a.kind, a.occurred_at HAVING count(*) = 5
), lifecycle AS (
    SELECT CASE WHEN status_after = 'PAUSED' THEN 'PAUSE_SURGE' ELSE 'CANCEL_SURGE' END AS kind,
           (effective_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS event_day, count(DISTINCT subscription_id) AS event_count
    FROM subscription_event WHERE phase = 'APPLIED' AND status_after IN ('PAUSED', 'CANCELLED')
      AND status_before IS DISTINCT FROM status_after GROUP BY 1, 2
)
SELECT kind || ':' || occurred_at AS alert_id, kind, occurred_at, event_count, NULL::uuid AS subscription_id,
       NULL::uuid AS order_id, NULL::integer AS sequence_no, NULL::text AS reason_code FROM login_alerts
UNION ALL
SELECT 'IPN:' || a.id, 'IPN_REJECTED', a.occurred_at, 1, p.subscription_id, p.order_id, p.sequence_no, a.reason_code
FROM audit_log a LEFT JOIN payment_attempt t ON t.id = a.attempt_id
LEFT JOIN reporting.v_subscription_periods p ON p.period_id = t.period_id WHERE a.action = 'VNPAY_IPN_REJECTED'
UNION ALL
SELECT now_day.kind || ':' || now_day.event_day, now_day.kind,
       now_day.event_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh', now_day.event_count, NULL, NULL, NULL, NULL
FROM lifecycle now_day WHERE now_day.event_count >= 5 AND now_day.event_count * 7 >= 2 * (
    SELECT COALESCE(sum(prev.event_count), 0) FROM lifecycle prev
    WHERE prev.kind = now_day.kind AND prev.event_day >= now_day.event_day - 7 AND prev.event_day < now_day.event_day
)
UNION ALL
SELECT 'PAYMENT:' || a.attempt_id, CASE WHEN a.status = 'FAILED' THEN 'PAYMENT_FAILED' ELSE 'PAYMENT_RECOVERED' END,
       COALESCE(a.resolved_at, a.started_at), 1, a.subscription_id, o.order_id, a.sequence_no, a.failure_code
FROM reporting.v_payment_attempts a LEFT JOIN reporting.v_dashboard_orders o ON o.period_id = a.period_id
WHERE a.status = 'FAILED' OR (a.status = 'SUCCEEDED' AND o.recovered AND a.attempt_no > 1);

DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'd1_report') THEN
        GRANT USAGE ON SCHEMA reporting TO d1_report;
        GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO d1_report;
    END IF;
END $$;
