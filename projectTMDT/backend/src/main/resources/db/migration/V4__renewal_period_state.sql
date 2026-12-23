ALTER TABLE subscription
    ADD COLUMN paused_until timestamptz,
    ADD COLUMN cancel_requested_at timestamptz,
    ADD COLUMN cancelled_at timestamptz,
    ADD COLUMN cancel_reason text;
CREATE INDEX subscription_due_cutoff_idx ON subscription (next_cutoff_at)
    WHERE status IN ('ACTIVE', 'PAUSED', 'PAST_DUE');

ALTER TABLE subscription_period
    ADD COLUMN d0_at timestamptz,
    ADD COLUMN next_action_at timestamptz,
    ADD COLUMN next_action_type text CHECK (next_action_type IN ('D0', 'D2', 'D5', 'FINAL_CHECK', 'MANUAL', 'PAST_DUE_END')),
    ADD COLUMN past_due_at timestamptz,
    ADD COLUMN past_due_until timestamptz,
    ADD COLUMN skip_reason text,
    ADD CONSTRAINT subscription_period_action_pair CHECK ((next_action_at IS NULL) = (next_action_type IS NULL));
CREATE INDEX subscription_period_due_action_idx ON subscription_period (next_action_at)
    WHERE kind = 'RENEWAL' AND next_action_at IS NOT NULL;

ALTER TABLE payment_method ADD COLUMN revoked_at timestamptz;
ALTER TABLE payment_attempt
    ADD COLUMN payment_method_id uuid REFERENCES payment_method,
    ADD COLUMN auto_slot text CHECK (auto_slot IN ('D0', 'D2', 'D5')),
    ADD COLUMN started_at timestamptz,
    ADD CONSTRAINT payment_auto_slot_unique UNIQUE (period_id, auto_slot),
    ADD CONSTRAINT payment_auto_slot_matches_trigger CHECK ((trigger = 'AUTO') = (auto_slot IS NOT NULL)),
    ADD CONSTRAINT payment_provider_trigger CHECK (
        (provider = 'VNPAY' AND trigger = 'CHECKOUT' AND payment_method_id IS NULL)
        OR (provider = 'SIMULATOR' AND trigger IN ('AUTO', 'MANUAL') AND payment_method_id IS NOT NULL)
    );

ALTER TABLE stock_reservation ALTER COLUMN expires_at DROP NOT NULL;
ALTER TABLE delivery_order ADD COLUMN delivered_at timestamptz;
CREATE UNIQUE INDEX one_renewal_event_per_order ON web_event (order_id) WHERE event_type = 'renewal_paid';
