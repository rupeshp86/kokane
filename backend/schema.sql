CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN CREATE TYPE user_role AS ENUM ('MANAGING_ADVOCATE', 'ASSOCIATE', 'PARALEGAL', 'ACCOUNTS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE membership_role AS ENUM ('MANAGING_ADVOCATE', 'ASSOCIATE', 'PARALEGAL', 'ACCOUNTS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE client_status AS ENUM ('ACTIVE', 'PROSPECTIVE', 'ARCHIVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE matter_status AS ENUM ('ACTIVE', 'ON_HOLD', 'CLOSED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE matter_priority AS ENUM ('NORMAL', 'HIGH', 'CRITICAL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE task_status AS ENUM ('PLANNED', 'IN_PROGRESS', 'REVIEW', 'BLOCKED', 'COMPLETED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE task_priority AS ENUM ('NORMAL', 'HIGH', 'CRITICAL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE calendar_event_kind AS ENUM ('HEARING', 'OFFICE_VISIT', 'FOCUS_BLOCK', 'DEADLINE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE calendar_event_status AS ENUM ('CONFIRMED', 'TENTATIVE', 'AWAITED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE document_state AS ENUM ('DRAFT', 'REVIEW', 'APPROVED', 'FINAL', 'ARCHIVED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE note_visibility AS ENUM ('MANAGING_ADVOCATE', 'ASSIGNED_TEAM', 'WORKSPACE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(160) NOT NULL, slug varchar(120) UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email varchar(320) UNIQUE NOT NULL, full_name varchar(160) NOT NULL, password_hash varchar(512) NOT NULL,
  role user_role NOT NULL DEFAULT 'ASSOCIATE', is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS workspace_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role membership_role NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(workspace_id, user_id)
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, refresh_token_hash varchar(128) UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL, revoked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS team_invitations (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash varchar(128) UNIQUE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, name varchar(200) NOT NULL,
  email varchar(320), phone varchar(40), preferred_language varchar(40) NOT NULL DEFAULT 'English', status client_status NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS client_onboarding (
  client_id uuid PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
  intake_stage varchar(40), conflict_status varchar(40), relationship_owner uuid REFERENCES users(id) ON DELETE SET NULL,
  consultation_at timestamptz, engagement_scope text
);
CREATE TABLE IF NOT EXISTS matters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, client_id uuid NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  lead_advocate_id uuid REFERENCES users(id) ON DELETE SET NULL, title varchar(240) NOT NULL, practice_area varchar(120) NOT NULL,
  status matter_status NOT NULL DEFAULT 'ACTIVE', priority matter_priority NOT NULL DEFAULT 'NORMAL', restricted boolean NOT NULL DEFAULT false,
  next_action varchar(300), next_date timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS proceedings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, matter_id uuid NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  title varchar(240) NOT NULL, reference varchar(120), forum varchar(220) NOT NULL, location varchar(200), status varchar(80) NOT NULL DEFAULT 'active', next_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title varchar(200) NOT NULL, venue_type varchar(40) NOT NULL, location varchar(500) NOT NULL,
  district varchar(120), phone varchar(40), map_url varchar(2048), status varchar(20) NOT NULL DEFAULT 'active'
);
CREATE INDEX IF NOT EXISTS ix_venues_workspace_id ON venues(workspace_id);
CREATE TABLE IF NOT EXISTS proceeding_details (
  proceeding_id uuid PRIMARY KEY REFERENCES proceedings(id) ON DELETE CASCADE,
  venue_id uuid REFERENCES venues(id) ON DELETE RESTRICT, short_name varchar(200)
);
CREATE INDEX IF NOT EXISTS ix_proceeding_details_venue_id ON proceeding_details(venue_id);
CREATE TABLE IF NOT EXISTS proceeding_clients (
  proceeding_id uuid REFERENCES proceedings(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE RESTRICT,
  PRIMARY KEY (proceeding_id, client_id)
);
CREATE INDEX IF NOT EXISTS ix_proceeding_clients_client_id ON proceeding_clients(client_id);
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, matter_id uuid REFERENCES matters(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES users(id) ON DELETE SET NULL, title varchar(300) NOT NULL, description text, status task_status NOT NULL DEFAULT 'PLANNED',
  priority task_priority NOT NULL DEFAULT 'NORMAL', due_at timestamptz, completed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS task_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, depends_on_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(task_id, depends_on_id), CHECK(task_id <> depends_on_id)
);
CREATE TABLE IF NOT EXISTS task_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, remind_at timestamptz NOT NULL,
  channel varchar(30) NOT NULL DEFAULT 'in_app', completed_at timestamptz
);
CREATE TABLE IF NOT EXISTS calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, matter_id uuid REFERENCES matters(id) ON DELETE SET NULL,
  proceeding_id uuid REFERENCES proceedings(id) ON DELETE SET NULL, owner_id uuid REFERENCES users(id) ON DELETE SET NULL, title varchar(240) NOT NULL, detail varchar(500),
  kind calendar_event_kind NOT NULL, status calendar_event_status NOT NULL DEFAULT 'CONFIRMED', starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
  reminder_minutes integer, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(ends_at > starts_at)
);
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, matter_id uuid REFERENCES matters(id) ON DELETE SET NULL,
  uploaded_by_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT, name varchar(300) NOT NULL, mime_type varchar(120) NOT NULL, storage_key varchar(500) UNIQUE NOT NULL,
  checksum varchar(128) NOT NULL, size_bytes integer NOT NULL CHECK(size_bytes >= 0), version integer NOT NULL DEFAULT 1,
  state document_state NOT NULL DEFAULT 'REVIEW', extracted_text text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hearing_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  proceeding_id uuid NOT NULL REFERENCES proceedings(id) ON DELETE RESTRICT, matter_id uuid NOT NULL REFERENCES matters(id) ON DELETE RESTRICT,
  event_id uuid UNIQUE REFERENCES calendar_events(id) ON DELETE RESTRICT, request_id uuid NOT NULL,
  title varchar(200) NOT NULL, held_at timestamptz NOT NULL, result varchar(40), summary text NOT NULL, directions text,
  status calendar_event_status NOT NULL, next_date timestamptz, next_action text, date_source varchar(500),
  follow_up boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(workspace_id, request_id)
);
CREATE TABLE IF NOT EXISTS hearing_clients (
  hearing_id uuid REFERENCES hearing_outcomes(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE RESTRICT, PRIMARY KEY (hearing_id, client_id)
);
CREATE TABLE IF NOT EXISTS task_details (
  task_id uuid PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  proceeding_id uuid REFERENCES proceedings(id) ON DELETE RESTRICT,
  parent_task_id uuid REFERENCES tasks(id) ON DELETE RESTRICT,
  event_id uuid REFERENCES calendar_events(id) ON DELETE RESTRICT,
  hearing_id uuid UNIQUE REFERENCES hearing_outcomes(id) ON DELETE RESTRICT, blocker_reason text
);
CREATE TABLE IF NOT EXISTS calendar_event_details (
  event_id uuid PRIMARY KEY REFERENCES calendar_events(id) ON DELETE CASCADE,
  venue_id uuid REFERENCES venues(id) ON DELETE RESTRICT,
  hearing_id uuid UNIQUE REFERENCES hearing_outcomes(id) ON DELETE RESTRICT,
  room varchar(200), agenda text, checklist json NOT NULL DEFAULT '[]'::json
);
CREATE TABLE IF NOT EXISTS event_documents (
  event_id uuid REFERENCES calendar_event_details(event_id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE RESTRICT, PRIMARY KEY (event_id, document_id)
);
CREATE INDEX IF NOT EXISTS ix_hearing_outcomes_workspace_id ON hearing_outcomes(workspace_id);
CREATE INDEX IF NOT EXISTS ix_hearing_outcomes_proceeding_id ON hearing_outcomes(proceeding_id);
CREATE INDEX IF NOT EXISTS ix_hearing_outcomes_matter_id ON hearing_outcomes(matter_id);
CREATE INDEX IF NOT EXISTS ix_task_details_proceeding_id ON task_details(proceeding_id);
CREATE INDEX IF NOT EXISTS ix_task_details_parent_task_id ON task_details(parent_task_id);
CREATE INDEX IF NOT EXISTS ix_task_details_event_id ON task_details(event_id);
CREATE INDEX IF NOT EXISTS ix_event_documents_document_id ON event_documents(document_id);
CREATE TABLE IF NOT EXISTS discussion_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, matter_id uuid REFERENCES matters(id) ON DELETE SET NULL,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT, title varchar(300) NOT NULL, body text NOT NULL, visibility note_visibility NOT NULL DEFAULT 'MANAGING_ADVOCATE',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action varchar(120) NOT NULL, entity_type varchar(80) NOT NULL, entity_id uuid, metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_clients_workspace_name ON clients(workspace_id, name);
CREATE INDEX IF NOT EXISTS ix_matters_workspace_status ON matters(workspace_id, status);
CREATE INDEX IF NOT EXISTS ix_tasks_workspace_status_due ON tasks(workspace_id, status, due_at);
CREATE INDEX IF NOT EXISTS ix_calendar_workspace_start ON calendar_events(workspace_id, starts_at);


CREATE TABLE IF NOT EXISTS land_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  matter_id uuid NOT NULL REFERENCES matters(id) ON DELETE RESTRICT, proceeding_id uuid REFERENCES proceedings(id) ON DELETE RESTRICT,
  title varchar(200) NOT NULL, status varchar(40) NOT NULL, record_type varchar(120) NOT NULL, reference varchar(200) NOT NULL,
  village varchar(200) NOT NULL, taluka varchar(200), district varchar(200), source varchar(500), notes text
);
CREATE TABLE IF NOT EXISTS bail_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  matter_id uuid NOT NULL REFERENCES matters(id) ON DELETE RESTRICT, proceeding_id uuid NOT NULL REFERENCES proceedings(id) ON DELETE RESTRICT,
  title varchar(200) NOT NULL, status varchar(40) NOT NULL, application_type varchar(120) NOT NULL,
  reference varchar(200), police_station varchar(200), custody_at timestamptz, next_date timestamptz, notes text
);
CREATE TABLE IF NOT EXISTS document_links (
  document_id uuid PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE, client_id uuid REFERENCES clients(id) ON DELETE RESTRICT,
  proceeding_id uuid REFERENCES proceedings(id) ON DELETE RESTRICT, hearing_id uuid REFERENCES hearing_outcomes(id) ON DELETE RESTRICT,
  land_record_id uuid REFERENCES land_records(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS discussion_cases (
  note_id uuid PRIMARY KEY REFERENCES discussion_notes(id) ON DELETE CASCADE,
  proceeding_id uuid NOT NULL REFERENCES proceedings(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS ix_land_records_workspace_id ON land_records(workspace_id);
CREATE INDEX IF NOT EXISTS ix_land_records_matter_id ON land_records(matter_id);
CREATE INDEX IF NOT EXISTS ix_land_records_proceeding_id ON land_records(proceeding_id);
CREATE INDEX IF NOT EXISTS ix_bail_applications_workspace_id ON bail_applications(workspace_id);
CREATE INDEX IF NOT EXISTS ix_bail_applications_matter_id ON bail_applications(matter_id);
CREATE INDEX IF NOT EXISTS ix_bail_applications_proceeding_id ON bail_applications(proceeding_id);
CREATE INDEX IF NOT EXISTS ix_document_links_client_id ON document_links(client_id);
CREATE INDEX IF NOT EXISTS ix_document_links_proceeding_id ON document_links(proceeding_id);
CREATE INDEX IF NOT EXISTS ix_document_links_hearing_id ON document_links(hearing_id);
CREATE INDEX IF NOT EXISTS ix_document_links_land_record_id ON document_links(land_record_id);
CREATE INDEX IF NOT EXISTS ix_discussion_cases_proceeding_id ON discussion_cases(proceeding_id);

DO $$ BEGIN CREATE TYPE invoice_kind AS ENUM ('INVOICE','EXPENSE','PAYMENT','QUOTE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TYPE invoice_kind ADD VALUE IF NOT EXISTS 'QUOTE';
DO $$ BEGIN CREATE TYPE invoice_status AS ENUM ('DRAFT','ISSUED','PAID','OVERDUE','CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  matter_id uuid REFERENCES matters(id) ON DELETE SET NULL, client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number varchar(80) NOT NULL, title varchar(300) NOT NULL, kind invoice_kind NOT NULL DEFAULT 'INVOICE',
  amount integer NOT NULL, status invoice_status NOT NULL DEFAULT 'ISSUED', due_date timestamptz, paid_at timestamptz,
  notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_invoices_workspace_id ON invoices(workspace_id);
CREATE INDEX IF NOT EXISTS ix_invoices_matter_id ON invoices(matter_id);
CREATE INDEX IF NOT EXISTS ix_invoices_client_id ON invoices(client_id);

CREATE TABLE IF NOT EXISTS user_photos (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, jpeg_data text NOT NULL
);

CREATE TABLE IF NOT EXISTS push_devices (
  installation_id varchar(128) PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_push_devices_user_id ON push_devices(user_id);
CREATE INDEX IF NOT EXISTS ix_push_devices_workspace_id ON push_devices(workspace_id);
CREATE TABLE IF NOT EXISTS push_deliveries (
  installation_id varchar(128) REFERENCES push_devices(installation_id) ON DELETE CASCADE,
  reminder_key varchar(180), sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (installation_id, reminder_key)
);
