CREATE TABLE quiz_result (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    browser_session_id uuid NOT NULL,
    quiz_version integer NOT NULL,
    answers jsonb NOT NULL,
    recommended_plan_version_id uuid REFERENCES plan_version,
    created_at timestamptz NOT NULL DEFAULT now()
);
