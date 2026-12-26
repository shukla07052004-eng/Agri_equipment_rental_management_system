ALTER TABLE users
ADD COLUMN IF NOT EXISTS phone TEXT;

ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(12, 2) NOT NULL DEFAULT 1000;
ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS acre_rate NUMERIC(12, 2) NOT NULL DEFAULT 900;
ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS engine_hours NUMERIC(10, 1) NOT NULL DEFAULT 0;
ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS service_interval_hours NUMERIC(10, 1) NOT NULL DEFAULT 250;
ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS service_due_hours NUMERIC(10, 1) NOT NULL DEFAULT 250;
ALTER TABLE equipment
ADD COLUMN IF NOT EXISTS deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 1000;
ALTER TABLE workers
ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE
SET NULL;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS queue_no BIGSERIAL;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'staff_entry';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS group_name TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS rate_unit TEXT NOT NULL DEFAULT 'day';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS quantity NUMERIC(10, 2) NOT NULL DEFAULT 1;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS unit_rate NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS start_time TIME NOT NULL DEFAULT '06:00';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS duration_hours NUMERIC(6, 2) NOT NULL DEFAULT 8;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS operator_id BIGINT REFERENCES workers(worker_id);
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS travel_minutes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS checkout_condition TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS return_condition TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS returned_at TIMESTAMPTZ;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS late_days INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS late_fee NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS damage_fee NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS deposit_refund NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS invoice_no TEXT;
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS jobs (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    operator_id BIGINT REFERENCES workers(worker_id),
    status TEXT NOT NULL DEFAULT 'assigned',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    start_meter NUMERIC(10, 1),
    end_meter NUMERIC(10, 1),
    area_acres NUMERIC(10, 2),
    photo_url TEXT NOT NULL DEFAULT '',
    completion_notes TEXT NOT NULL DEFAULT '',
    farmer_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    farmer_confirmed_at TIMESTAMPTZ,
    operator_pay NUMERIC(12, 2) NOT NULL DEFAULT 0,
    follow_up_booking_id BIGINT REFERENCES bookings(id) ON DELETE
    SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS follow_up_booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS fuel_logs (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipment(id),
    job_id BIGINT REFERENCES jobs(id) ON DELETE
    SET NULL,
        worker_id BIGINT REFERENCES workers(worker_id),
        litres NUMERIC(10, 2) NOT NULL CHECK (litres > 0),
        amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
        meter_hours NUMERIC(10, 1),
        note TEXT NOT NULL DEFAULT '',
        logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS expenses (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT REFERENCES equipment(id) ON DELETE
    SET NULL,
        category TEXT NOT NULL,
        amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
        expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
        note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS spare_parts (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    machine_category TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 1,
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS part_usage (
    id BIGSERIAL PRIMARY KEY,
    part_id BIGINT NOT NULL REFERENCES spare_parts(id),
    maintenance_id BIGINT REFERENCES maintenance(id) ON DELETE
    SET NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE maintenance
ADD COLUMN IF NOT EXISTS engine_hours_due NUMERIC(10, 1);
ALTER TABLE maintenance
ADD COLUMN IF NOT EXISTS mechanic TEXT NOT NULL DEFAULT '';
ALTER TABLE maintenance
ADD COLUMN IF NOT EXISTS part_id BIGINT REFERENCES spare_parts(id);
CREATE TABLE IF NOT EXISTS operator_payments (
    id BIGSERIAL PRIMARY KEY,
    worker_id BIGINT NOT NULL REFERENCES workers(worker_id),
    job_id BIGINT REFERENCES jobs(id) ON DELETE
    SET NULL,
        amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
        payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
        note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS subsidy_claims (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT REFERENCES equipment(id) ON DELETE
    SET NULL,
        title TEXT NOT NULL,
        purchase_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        subsidy_percent NUMERIC(5, 2) NOT NULL DEFAULT 40,
        claim_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        submitted_at DATE,
        received_at DATE,
        note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    farmer_id BIGINT REFERENCES farmers(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'reminder',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_queue_no ON bookings(queue_no);
CREATE INDEX IF NOT EXISTS idx_bookings_operator ON bookings(operator_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status, started_at);
CREATE INDEX IF NOT EXISTS idx_fuel_equipment ON fuel_logs(equipment_id, logged_at);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_notifications_farmer ON notifications(farmer_id, read_at);
