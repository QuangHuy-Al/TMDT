CREATE TABLE app_user (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email_normalized text NOT NULL UNIQUE,
    display_name text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE spring_session (
    primary_id char(36) PRIMARY KEY,
    session_id char(36) NOT NULL UNIQUE,
    creation_time bigint NOT NULL,
    last_access_time bigint NOT NULL,
    max_inactive_interval integer NOT NULL,
    expiry_time bigint NOT NULL,
    principal_name varchar(100)
);
CREATE INDEX spring_session_expiry_idx ON spring_session (expiry_time);
CREATE INDEX spring_session_principal_idx ON spring_session (principal_name);
CREATE TABLE spring_session_attributes (
    session_primary_id char(36) NOT NULL REFERENCES spring_session (primary_id) ON DELETE CASCADE,
    attribute_name varchar(200) NOT NULL,
    attribute_bytes bytea NOT NULL,
    PRIMARY KEY (session_primary_id, attribute_name)
);

CREATE TABLE auth_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    principal_key text NOT NULL,
    client_ip text NOT NULL,
    success boolean NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_event_principal_idx ON auth_event (principal_key, occurred_at);
CREATE INDEX auth_event_ip_idx ON auth_event (client_ip, occurred_at);

CREATE TABLE customer_address (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id uuid NOT NULL REFERENCES app_user,
    recipient_name text NOT NULL,
    phone text NOT NULL,
    address_line text NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    shipping_zone_code text NOT NULL CHECK (shipping_zone_code IN ('ZONE_A', 'ZONE_B')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (customer_id, id)
);

CREATE TABLE catalog_sku (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text NOT NULL UNIQUE,
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    category text NOT NULL CHECK (category IN ('COFFEE', 'TEA', 'ACCESSORY')),
    weight_grams integer CHECK (weight_grams > 0),
    addon_price_vnd bigint CHECK (addon_price_vnd > 0),
    active boolean NOT NULL DEFAULT true
);
CREATE TABLE inventory (
    sku_id uuid PRIMARY KEY REFERENCES catalog_sku,
    on_hand_qty integer NOT NULL,
    reserved_qty integer NOT NULL DEFAULT 0,
    CHECK (reserved_qty >= 0 AND reserved_qty <= on_hand_qty)
);

CREATE TABLE plan (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    summary text NOT NULL,
    active boolean NOT NULL DEFAULT true
);
CREATE TABLE plan_version (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id uuid NOT NULL REFERENCES plan,
    cycle text NOT NULL CHECK (cycle IN ('BIWEEKLY', 'MONTHLY')),
    version_no integer NOT NULL DEFAULT 1 CHECK (version_no > 0),
    recurring_price_vnd bigint NOT NULL CHECK (recurring_price_vnd > 0),
    active boolean NOT NULL DEFAULT true,
    UNIQUE (plan_id, cycle, version_no)
);
CREATE UNIQUE INDEX plan_version_current_idx ON plan_version (plan_id, cycle) WHERE active;
CREATE TABLE plan_component (
    plan_version_id uuid NOT NULL REFERENCES plan_version,
    sku_id uuid NOT NULL REFERENCES catalog_sku,
    quantity integer NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (plan_version_id, sku_id)
);

CREATE TABLE subscription (
    id uuid PRIMARY KEY,
    customer_id uuid NOT NULL REFERENCES app_user,
    plan_version_id uuid NOT NULL REFERENCES plan_version,
    delivery_address_id uuid NOT NULL,
    preferences jsonb NOT NULL,
    status text NOT NULL CHECK (status IN ('PENDING_ACTIVATION', 'ABANDONED', 'ACTIVE', 'PAUSED', 'PAST_DUE', 'CANCELLED')),
    anchor_delivery_on date,
    next_delivery_on date,
    next_cutoff_at timestamptz,
    activated_at timestamptz,
    abandoned_at timestamptz,
    active_payment_method_id uuid,
    FOREIGN KEY (customer_id, delivery_address_id) REFERENCES customer_address (customer_id, id)
);
CREATE TABLE payment_method (
    id uuid PRIMARY KEY,
    subscription_id uuid NOT NULL REFERENCES subscription,
    token_ref uuid NOT NULL UNIQUE,
    scenario text NOT NULL CHECK (scenario IN ('SUCCESS', 'RECOVER_ON_RETRY', 'DECLINE')),
    status text NOT NULL CHECK (status IN ('ACTIVE', 'REVOKED')),
    created_at timestamptz NOT NULL,
    UNIQUE (subscription_id, id)
);
CREATE UNIQUE INDEX payment_method_active_idx ON payment_method (subscription_id) WHERE status = 'ACTIVE';
ALTER TABLE subscription ADD FOREIGN KEY (id, active_payment_method_id) REFERENCES payment_method (subscription_id, id);

CREATE TABLE subscription_period (
    id uuid PRIMARY KEY,
    subscription_id uuid NOT NULL REFERENCES subscription,
    sequence_no integer NOT NULL CHECK (sequence_no > 0),
    kind text NOT NULL CHECK (kind IN ('INITIAL', 'RENEWAL')),
    status text NOT NULL CHECK (status IN (
        'SCHEDULED', 'WAITING_STOCK', 'AWAITING_PAYMENT', 'VERIFYING', 'PAYMENT_FAILED',
        'PAST_DUE', 'NEEDS_REVIEW', 'PAID', 'SKIPPED', 'CLOSED'
    )),
    address_snapshot jsonb NOT NULL,
    preferences_snapshot jsonb NOT NULL,
    plan_version_id uuid NOT NULL REFERENCES plan_version,
    scheduled_delivery_on date NOT NULL,
    cutoff_at timestamptz NOT NULL,
    next_cutoff_at_on_payment timestamptz,
    box_vnd bigint NOT NULL CHECK (box_vnd >= 0),
    addons_vnd bigint NOT NULL CHECK (addons_vnd >= 0),
    shipping_vnd bigint NOT NULL CHECK (shipping_vnd >= 0),
    discount_vnd bigint NOT NULL CHECK (discount_vnd BETWEEN 0 AND box_vnd),
    total_vnd bigint NOT NULL CHECK (total_vnd = box_vnd + addons_vnd + shipping_vnd - discount_vnd),
    UNIQUE (subscription_id, sequence_no)
);
CREATE TABLE period_item (
    period_id uuid NOT NULL REFERENCES subscription_period,
    sku_id uuid NOT NULL REFERENCES catalog_sku,
    sku_name_snapshot text NOT NULL,
    kind text NOT NULL CHECK (kind IN ('BOX_COMPONENT', 'ADDON')),
    weight_grams integer,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price_vnd bigint NOT NULL CHECK (unit_price_vnd >= 0),
    PRIMARY KEY (period_id, sku_id)
);
CREATE TABLE checkout_session (
    id uuid PRIMARY KEY,
    period_id uuid NOT NULL UNIQUE REFERENCES subscription_period,
    checkout_intent_id uuid NOT NULL,
    replaces_checkout_id uuid REFERENCES checkout_session,
    status text NOT NULL CHECK (status IN ('OPEN', 'COMPLETED', 'EXPIRED')),
    expires_at timestamptz NOT NULL,
    expired_at timestamptz,
    renewal_consent_at timestamptz NOT NULL,
    promotion_eligible boolean NOT NULL,
    promotion_reason text NOT NULL,
    browser_session_id uuid,
    CHECK ((promotion_eligible AND promotion_reason = 'APPLIED') OR
           (NOT promotion_eligible AND promotion_reason = 'ALREADY_USED'))
);
CREATE UNIQUE INDEX checkout_open_intent_idx ON checkout_session (checkout_intent_id) WHERE status = 'OPEN';
CREATE UNIQUE INDEX checkout_completed_intent_idx ON checkout_session (checkout_intent_id) WHERE status = 'COMPLETED';
CREATE INDEX checkout_expiry_idx ON checkout_session (expires_at) WHERE status = 'OPEN';

CREATE TABLE stock_reservation (
    id uuid PRIMARY KEY,
    period_id uuid NOT NULL REFERENCES subscription_period,
    status text NOT NULL CHECK (status IN ('HELD', 'RELEASED', 'CONSUMED')),
    expires_at timestamptz NOT NULL
);
CREATE UNIQUE INDEX stock_reservation_held_idx ON stock_reservation (period_id) WHERE status = 'HELD';
CREATE TABLE stock_reservation_item (
    reservation_id uuid NOT NULL REFERENCES stock_reservation,
    sku_id uuid NOT NULL REFERENCES catalog_sku,
    quantity integer NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (reservation_id, sku_id)
);
CREATE TABLE promotion_claim (
    customer_id uuid NOT NULL REFERENCES app_user,
    promotion_code text NOT NULL,
    checkout_id uuid NOT NULL UNIQUE REFERENCES checkout_session,
    state text NOT NULL CHECK (state IN ('RESERVED', 'REDEEMED')),
    reserved_until timestamptz NOT NULL,
    redeemed_at timestamptz,
    PRIMARY KEY (customer_id, promotion_code)
);

CREATE TABLE payment_attempt (
    id uuid PRIMARY KEY,
    period_id uuid NOT NULL REFERENCES subscription_period,
    attempt_no integer NOT NULL,
    trigger text NOT NULL DEFAULT 'CHECKOUT',
    provider text NOT NULL DEFAULT 'VNPAY',
    txn_ref text NOT NULL UNIQUE,
    expected_amount_vnd bigint NOT NULL CHECK (expected_amount_vnd > 0),
    status text NOT NULL CHECK (status IN ('CREATED', 'PENDING', 'VERIFYING', 'FAILED', 'SUCCEEDED')),
    redirect_url text,
    provider_txn_no text,
    failure_code text,
    review_state text CHECK (review_state IN ('PENDING', 'ACCEPTED', 'REFUND_PENDING', 'REFUNDED')),
    review_reason text,
    review_opened_at timestamptz,
    review_resolved_at timestamptz,
    review_version bigint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL,
    resolved_at timestamptz,
    UNIQUE (period_id, attempt_no),
    UNIQUE (period_id, id)
);
CREATE UNIQUE INDEX payment_open_period_idx ON payment_attempt (period_id)
    WHERE status IN ('CREATED', 'PENDING', 'VERIFYING');
CREATE INDEX payment_review_idx ON payment_attempt (review_opened_at) WHERE review_state = 'PENDING';
CREATE TABLE payment_notice (
    attempt_id uuid NOT NULL REFERENCES payment_attempt,
    source text NOT NULL,
    notice_key text NOT NULL,
    received_at timestamptz NOT NULL,
    response_code text NOT NULL,
    transaction_status text NOT NULL,
    amount_vnd bigint NOT NULL,
    PRIMARY KEY (attempt_id, source, notice_key)
);
CREATE TABLE period_payment (
    period_id uuid PRIMARY KEY REFERENCES subscription_period,
    attempt_id uuid NOT NULL UNIQUE,
    applied_at timestamptz NOT NULL,
    FOREIGN KEY (period_id, attempt_id) REFERENCES payment_attempt (period_id, id)
);
CREATE TABLE delivery_order (
    id uuid PRIMARY KEY,
    order_no text NOT NULL UNIQUE,
    period_id uuid NOT NULL UNIQUE REFERENCES period_payment,
    status text NOT NULL CHECK (status IN ('PREPARING', 'PACKING', 'SHIPPING', 'DELIVERED', 'DELIVERY_FAILED')),
    promised_delivery_on date NOT NULL,
    created_at timestamptz NOT NULL
);
CREATE TABLE invoice_document (
    id uuid PRIMARY KEY,
    order_id uuid NOT NULL UNIQUE REFERENCES delivery_order,
    document_no text NOT NULL UNIQUE,
    verification_code uuid NOT NULL UNIQUE,
    status text NOT NULL CHECK (status IN ('VALID', 'REVOKED')),
    issued_at timestamptz NOT NULL
);
CREATE TABLE inventory_movement (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku_id uuid NOT NULL REFERENCES catalog_sku,
    order_id uuid NOT NULL REFERENCES delivery_order,
    delta_qty integer NOT NULL CHECK (delta_qty < 0),
    kind text NOT NULL DEFAULT 'ORDER_CONSUMED',
    created_at timestamptz NOT NULL,
    UNIQUE (sku_id, order_id)
);

CREATE TABLE api_idempotency (
    actor_id uuid NOT NULL REFERENCES app_user,
    operation text NOT NULL,
    idempotency_key text NOT NULL,
    request_fingerprint text NOT NULL,
    response jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (actor_id, operation, idempotency_key)
);
CREATE TABLE audit_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    action text NOT NULL,
    reason_code text NOT NULL,
    attempt_id uuid REFERENCES payment_attempt,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE outbox_event (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type text NOT NULL,
    dedupe_key text NOT NULL UNIQUE,
    payload jsonb NOT NULL,
    status text NOT NULL DEFAULT 'PENDING',
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE web_event (
    id uuid PRIMARY KEY,
    event_type text NOT NULL,
    browser_session_id uuid,
    order_id uuid REFERENCES delivery_order,
    payload jsonb NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_purchase_event_per_order ON web_event (order_id) WHERE event_type = 'purchase';
