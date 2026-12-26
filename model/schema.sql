
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,

    role VARCHAR(30) NOT NULL
        CHECK (role IN ('admin', 'farmer', 'owner', 'staff')),

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_user ON sessions(user_id);

-- 2. FARMER PROFILES
CREATE TABLE farmer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farmer_code VARCHAR(30) UNIQUE NOT NULL,
    village VARCHAR(150),
    district VARCHAR(150),
    state VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. FIELDS
CREATE TABLE fields (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES farmer_profiles(id),
    name VARCHAR(150) NOT NULL,
    village VARCHAR(150),
    area_acres NUMERIC(10,2) NOT NULL,
    crop VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. OWNER PROFILES
CREATE TABLE owner_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(200),
    address TEXT,
    verification_status VARCHAR(30) DEFAULT 'pending'
        CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. EQUIPMENT
CREATE TABLE equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES owner_profiles(id),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    description TEXT,

    price_per_hour NUMERIC(12,2),
    price_per_day NUMERIC(12,2),
    price_per_acre NUMERIC(12,2),

    location VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE,
    approval_status VARCHAR(30) DEFAULT 'pending'
        CHECK (approval_status IN ('pending', 'approved', 'rejected')),

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. EQUIPMENT IMAGES
CREATE TABLE equipment_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. EQUIPMENT AVAILABILITY
CREATE TABLE equipment_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_blocked BOOLEAN DEFAULT FALSE,
    CHECK (end_time > start_time)
);

-- 8. BOOKINGS
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_number VARCHAR(40) UNIQUE NOT NULL,
    farmer_id UUID NOT NULL REFERENCES farmer_profiles(id),
    field_id UUID REFERENCES fields(id),

    booking_date TIMESTAMPTZ DEFAULT NOW(),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,

    status VARCHAR(30) DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'approved', 'rejected',
            'confirmed', 'in_progress', 'completed',
            'cancelled'
        )),

    total_amount NUMERIC(12,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CHECK (end_time > start_time)
);

-- 9. BOOKING ITEMS
CREATE TABLE booking_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id),
    quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
    rate NUMERIC(12,2) NOT NULL,
    rate_type VARCHAR(20) NOT NULL
        CHECK (rate_type IN ('hour', 'day', 'acre')),
    subtotal NUMERIC(12,2) NOT NULL
);

-- 10. OPERATORS
CREATE TABLE operators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id),
    owner_id UUID REFERENCES owner_profiles(id),
    experience_years INTEGER DEFAULT 0,
    is_available BOOLEAN DEFAULT TRUE
);

-- 11. JOBS
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    operator_id UUID REFERENCES operators(id),

    status VARCHAR(30) DEFAULT 'assigned'
        CHECK (status IN (
            'assigned', 'started', 'completed', 'cancelled'
        )),

    actual_start TIMESTAMPTZ,
    actual_end TIMESTAMPTZ,
    actual_area_acres NUMERIC(10,2),
    completion_notes TEXT,
    farmer_confirmed BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. PAYMENTS
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(30),
    transaction_id VARCHAR(255) UNIQUE,

    status VARCHAR(30) DEFAULT 'pending'
        CHECK (status IN ('pending', 'success', 'failed', 'refunded')),

    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. INVOICES
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL,
    tax_amount NUMERIC(12,2) DEFAULT 0,
    total_amount NUMERIC(12,2) NOT NULL,
    issued_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. REVIEWS
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID UNIQUE NOT NULL REFERENCES bookings(id),
    farmer_id UUID NOT NULL REFERENCES farmer_profiles(id),
    equipment_id UUID NOT NULL REFERENCES equipment(id),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. NOTIFICATIONS
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. WHATSAPP LOGS
CREATE TABLE whatsapp_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    phone VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    message_type VARCHAR(50),
    provider_message_id VARCHAR(255),
    status VARCHAR(30) DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. AUDIT LOGS
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(150) NOT NULL,
    entity_type VARCHAR(100),
    entity_id UUID,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_fields_farmer ON fields(farmer_id);
CREATE INDEX idx_equipment_owner ON equipment(owner_id);
CREATE INDEX idx_equipment_category ON equipment(category);
CREATE INDEX idx_bookings_farmer ON bookings(farmer_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_booking_items_booking ON booking_items(booking_id);
CREATE INDEX idx_jobs_booking ON jobs(booking_id);
CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);

SELECT * FROM users
