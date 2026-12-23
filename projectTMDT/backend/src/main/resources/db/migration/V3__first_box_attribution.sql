CREATE TABLE customer_browser_session (
    customer_id uuid NOT NULL REFERENCES app_user,
    browser_session_id uuid NOT NULL,
    recognized_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (customer_id, browser_session_id)
);
CREATE INDEX web_event_browser_time_idx ON web_event (browser_session_id, occurred_at, id);
CREATE TABLE campaign (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    utm_source text NOT NULL,
    utm_medium text NOT NULL,
    utm_campaign text NOT NULL,
    UNIQUE (utm_source, utm_medium, utm_campaign)
);
CREATE TABLE customer_acquisition (
    customer_id uuid PRIMARY KEY REFERENCES app_user,
    campaign_id uuid REFERENCES campaign,
    first_order_id uuid NOT NULL UNIQUE REFERENCES delivery_order,
    acquired_at timestamptz NOT NULL
);
CREATE TABLE subscription_event (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id uuid NOT NULL REFERENCES subscription,
    type text NOT NULL,
    phase text NOT NULL,
    effective_at timestamptz NOT NULL,
    new_plan_version_id uuid REFERENCES plan_version,
    status_before text,
    status_after text
);
CREATE INDEX subscription_event_lookup_idx ON subscription_event (subscription_id, effective_at);
