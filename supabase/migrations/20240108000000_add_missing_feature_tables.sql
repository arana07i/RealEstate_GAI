-- Feature tables referenced by the application but not previously included in
-- the migration history. All tenant-owned rows are protected by agency RLS.

CREATE TABLE IF NOT EXISTS public.agency_settings (
  agency_id UUID PRIMARY KEY REFERENCES public.agencies(id) ON DELETE CASCADE,
  backup_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  security_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.agency_usage_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  month TEXT NOT NULL CHECK (month ~ '^[0-9]{4}-[0-9]{2}$'),
  property_count INTEGER NOT NULL DEFAULT 0 CHECK (property_count >= 0),
  inquiry_count INTEGER NOT NULL DEFAULT 0 CHECK (inquiry_count >= 0),
  lead_count INTEGER NOT NULL DEFAULT 0 CHECK (lead_count >= 0),
  user_count INTEGER NOT NULL DEFAULT 0 CHECK (user_count >= 0),
  api_requests INTEGER NOT NULL DEFAULT 0 CHECK (api_requests >= 0),
  storage_used_mb NUMERIC NOT NULL DEFAULT 0 CHECK (storage_used_mb >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agency_id, month)
);

CREATE TABLE IF NOT EXISTS public.agent_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  agent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agent_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS public.automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  trigger TEXT NOT NULL,
  action TEXT NOT NULL,
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  action_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  run_count INTEGER NOT NULL DEFAULT 0 CHECK (run_count >= 0),
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT,
  tier TEXT NOT NULL CHECK (tier IN ('starter', 'professional', 'enterprise')),
  status TEXT NOT NULL CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  payment_method JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  stripe_invoice_id TEXT NOT NULL UNIQUE,
  amount BIGINT NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  status TEXT NOT NULL CHECK (status IN ('paid', 'open', 'void', 'uncollectible')),
  invoice_number TEXT NOT NULL,
  due_date TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  download_url TEXT,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID REFERENCES public.agencies(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'direct',
  visitor_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  visitor_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0 CHECK (file_size >= 0),
  mime_type TEXT NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'other' CHECK (document_type IN ('contract', 'inspection', 'report', 'other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  secret TEXT NOT NULL,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_triggered_at TIMESTAMPTZ,
  failure_count INTEGER NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
  last_delivery_at TIMESTAMPTZ,
  last_delivery_status INTEGER,
  last_delivery_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES public.webhooks(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_status INTEGER,
  response_body TEXT,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  duration_ms INTEGER
);

ALTER TABLE public.webhook_events
  ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_usage_metrics_agency_month ON public.agency_usage_metrics(agency_id, month);
CREATE INDEX IF NOT EXISTS idx_availability_agency_agent ON public.agent_availability(agency_id, agent_id);
CREATE INDEX IF NOT EXISTS idx_automation_rules_agency ON public.automation_rules(agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscriptions_agency ON public.subscriptions(agency_id);
CREATE INDEX IF NOT EXISTS idx_invoices_agency_created ON public.invoices(agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_agency_created ON public.page_views(agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_property_views_listing_created ON public.property_views(listing_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_user_created ON public.user_documents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhooks_agency ON public.webhooks(agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook ON public.webhook_deliveries(webhook_id, delivered_at DESC);

ALTER TABLE public.agency_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_usage_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members read agency settings" ON public.agency_settings;
DROP POLICY IF EXISTS "Members write agency settings" ON public.agency_settings;
CREATE POLICY "Members read agency settings" ON public.agency_settings FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members write agency settings" ON public.agency_settings FOR ALL TO authenticated
  USING (public.user_has_agency_access(agency_id)) WITH CHECK (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read usage metrics" ON public.agency_usage_metrics;
CREATE POLICY "Members read usage metrics" ON public.agency_usage_metrics FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read availability" ON public.agent_availability;
DROP POLICY IF EXISTS "Members write availability" ON public.agent_availability;
CREATE POLICY "Members read availability" ON public.agent_availability FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members write availability" ON public.agent_availability FOR ALL TO authenticated
  USING (public.user_has_agency_access(agency_id)) WITH CHECK (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read automation rules" ON public.automation_rules;
DROP POLICY IF EXISTS "Members write automation rules" ON public.automation_rules;
CREATE POLICY "Members read automation rules" ON public.automation_rules FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members write automation rules" ON public.automation_rules FOR ALL TO authenticated
  USING (public.user_has_agency_access(agency_id)) WITH CHECK (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read subscriptions" ON public.subscriptions;
CREATE POLICY "Members read subscriptions" ON public.subscriptions FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read invoices" ON public.invoices;
CREATE POLICY "Members read invoices" ON public.invoices FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read page views" ON public.page_views;
CREATE POLICY "Members read page views" ON public.page_views FOR SELECT TO authenticated
  USING (agency_id IS NULL OR public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read property views" ON public.property_views;
CREATE POLICY "Members read property views" ON public.property_views FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Users read own documents" ON public.user_documents;
DROP POLICY IF EXISTS "Users write own documents" ON public.user_documents;
CREATE POLICY "Users read own documents" ON public.user_documents FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Users write own documents" ON public.user_documents FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Members read webhooks" ON public.webhooks;
DROP POLICY IF EXISTS "Members write webhooks" ON public.webhooks;
CREATE POLICY "Members read webhooks" ON public.webhooks FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members write webhooks" ON public.webhooks FOR ALL TO authenticated
  USING (public.user_has_agency_access(agency_id)) WITH CHECK (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Members read webhook deliveries" ON public.webhook_deliveries;
CREATE POLICY "Members read webhook deliveries" ON public.webhook_deliveries FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.webhooks w
    WHERE w.id = webhook_id AND public.user_has_agency_access(w.agency_id)
  ));
