-- docs/contracts/supabase-schema.sql
-- Authoritative PostgreSQL Schema for TalimPal-Central
-- Operating Entity: Harihara Technical Solutions and Enterprises Pvt. Ltd.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. USERS & SUBSCRIPTION TIERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    phone_number TEXT,
    date_of_birth DATE,
    role TEXT NOT NULL DEFAULT 'operator'
        CHECK (role IN ('operator', 'institute', 'rental_provider', 'contractor', 'admin')),
    subscription_tier TEXT NOT NULL DEFAULT 'free'
        CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
    organization_name TEXT,
    max_seats INTEGER NOT NULL DEFAULT 1 CHECK (max_seats >= 1),
    is_verified_provider BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Automatically create a Free user profile row whenever someone signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name, role, subscription_tier)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'role', 'operator'),
        'free'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 2. VERIFICATION & COMPLIANCE VAULT (SUPPORTS INDIVIDUAL + ENTERPRISE LOOKUP)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    enterprise_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    subject_type TEXT NOT NULL DEFAULT 'person'
        CHECK (subject_type IN ('person', 'equipment')),
    subject_name TEXT NOT NULL,
    subject_dob DATE,
    registration_number TEXT,
    document_type TEXT NOT NULL
        CHECK (document_type IN (
            'dotm_license',
            'ctevt_certificate',
            'bluebook',
            'osh_pass',
            'trainer_cert',
            'fitness_tax_clearance'
        )),
    document_number TEXT NOT NULL,
    document_url TEXT NOT NULL,
    expires_at DATE,
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN ('pending', 'under_review', 'verified', 'rejected', 'expired')),
    reviewer_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_verifications_lookup_name ON public.verifications ( LOWER(subject_name) );
CREATE INDEX IF NOT EXISTS idx_verifications_lookup_dob ON public.verifications ( subject_dob );
CREATE INDEX IF NOT EXISTS idx_verifications_lookup_reg ON public.verifications ( UPPER(registration_number) );
CREATE INDEX IF NOT EXISTS idx_verifications_expires_at ON public.verifications ( expires_at );

-- ============================================================================
-- 3. EQUIPMENT RENTALS CATALOG (GUEST FILTERABLE, PRO/ENTERPRISE LISTINGS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.equipment_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    equipment_type TEXT NOT NULL
        CHECK (equipment_type IN (
            'excavator', 'backhoe', 'crane', 'tipper', 'loader',
            'roller', '18_wheeler', '4_wheeler', '2_wheeler', 'other'
        )),
    registration_number TEXT NOT NULL,
    state_province TEXT NOT NULL,
    district TEXT NOT NULL,
    city TEXT NOT NULL,
    rate_hourly_npr NUMERIC(12, 2) CHECK (rate_hourly_npr IS NULL OR rate_hourly_npr >= 0),
    rate_daily_npr NUMERIC(12, 2) NOT NULL CHECK (rate_daily_npr >= 0),
    operator_included BOOLEAN NOT NULL DEFAULT false,
    provider_rating NUMERIC(2, 1) NOT NULL DEFAULT 0.0
        CHECK (provider_rating >= 0.0 AND provider_rating <= 5.0),
    verification_id UUID REFERENCES public.verifications(id) ON DELETE SET NULL,
    is_compliance_verified BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_equipment_location
    ON public.equipment_listings (state_province, district, city);

-- ============================================================================
-- 4. CONTENT STUDIO COURSES & ONBOARDING MODULES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.studio_courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    trade_category TEXT NOT NULL,
    ctevt_code TEXT,
    is_ohs_compliant BOOLEAN NOT NULL DEFAULT false,
    is_free BOOLEAN NOT NULL DEFAULT false,
    price_npr NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price_npr >= 0),
    passing_threshold INTEGER NOT NULL DEFAULT 80
        CHECK (passing_threshold >= 50 AND passing_threshold <= 100),
    validity_days INTEGER NOT NULL DEFAULT 365 CHECK (validity_days > 0),
    modules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 5. TRAINING VOUCHERS & COURSE COMPLETIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.training_vouchers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    course_id UUID NOT NULL REFERENCES public.studio_courses(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    redeemed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    is_redeemed BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.course_completions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.studio_courses(id) ON DELETE CASCADE,
    score_percent INTEGER NOT NULL CHECK (score_percent >= 0 AND score_percent <= 100),
    passed BOOLEAN NOT NULL DEFAULT false,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (user_id, course_id)
);

-- ============================================================================
-- 6. DIRECT INQUIRIES (LOCKED FOR GUESTS, UNLOCKED FOR FREE+ SIGNED-IN USERS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.inquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    target_type TEXT NOT NULL CHECK (target_type IN ('equipment', 'training')),
    equipment_id UUID REFERENCES public.equipment_listings(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.studio_courses(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    contact_phone TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 7. TALIM-PAL QR DIGITAL PASSPORTS & FAIL-CLOSED SITE GATE LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.osh_passports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    operator_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    enterprise_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    course_id UUID REFERENCES public.studio_courses(id) ON DELETE SET NULL,
    qr_code_hash TEXT UNIQUE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    valid_until DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.site_gate_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    inspector_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    site_name TEXT NOT NULL,
    qr_code_hash TEXT NOT NULL,
    passport_id UUID REFERENCES public.osh_passports(id) ON DELETE SET NULL,
    access_granted BOOLEAN NOT NULL DEFAULT false,
    verdict TEXT NOT NULL CHECK (verdict IN ('ACCESS GRANTED', 'ACCESS DENIED')),
    missing_compliance_details JSONB NOT NULL DEFAULT '[]'::jsonb,
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 8. USER BUG REPORTS & SUPPORT TICKETS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'bug_report'
        CHECK (category IN ('bug_report', 'compliance_help', 'subscription', 'general')),
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    page_path TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- 9. SERVER-SIDE FAIL-CLOSED QR SITE GATE INSPECTOR FUNCTION (ENTERPRISE + ADMIN)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.verify_site_gate_qr(
    p_qr_code_hash TEXT,
    p_site_name TEXT DEFAULT 'Main Work Zone'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller_tier TEXT;
    v_caller_role TEXT;
    v_passport public.osh_passports%ROWTYPE;
    v_operator_name TEXT;
    v_course_title TEXT;
    v_missing TEXT[] := ARRAY[]::TEXT[];
    v_expired_doc RECORD;
    v_granted BOOLEAN := false;
    v_verdict TEXT := 'ACCESS DENIED';
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required to run Site Gate Inspector';
    END IF;

    SELECT subscription_tier, role INTO v_caller_tier, v_caller_role
    FROM public.users WHERE id = auth.uid();

    IF v_caller_tier IS DISTINCT FROM 'enterprise' AND v_caller_role IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Enterprise subscription or Admin access required for Site Gate Inspector';
    END IF;

    SELECT * INTO v_passport
    FROM public.osh_passports
    WHERE qr_code_hash = trim(p_qr_code_hash);

    IF NOT FOUND THEN
        v_missing := array_append(v_missing, 'QR code is not registered in Talim-Pal');
    ELSE
        SELECT full_name INTO v_operator_name FROM public.users WHERE id = v_passport.operator_id;
        SELECT title INTO v_course_title FROM public.studio_courses WHERE id = v_passport.course_id;

        IF NOT v_passport.is_active THEN
            v_missing := array_append(v_missing, 'Talim-Pal OHS Passport is deactivated or revoked');
        END IF;

        IF v_passport.valid_until < CURRENT_DATE THEN
            v_missing := array_append(
                v_missing,
                format('Training/Onboarding compliance (%s) expired on %s',
                       COALESCE(v_course_title, 'Site Onboarding'),
                       v_passport.valid_until::TEXT)
            );
        END IF;

        FOR v_expired_doc IN
            SELECT document_type, document_number, verification_status, expires_at
            FROM public.verifications
            WHERE user_id = v_passport.operator_id
              AND subject_type = 'person'
              AND (
                  verification_status IN ('rejected', 'expired')
                  OR (expires_at IS NOT NULL AND expires_at < CURRENT_DATE)
              )
        LOOP
            v_missing := array_append(
                v_missing,
                format('Non-compliant %s (%s): expired %s or status %s',
                       v_expired_doc.document_type,
                       v_expired_doc.document_number,
                       COALESCE(v_expired_doc.expires_at::TEXT, 'N/A'),
                       v_expired_doc.verification_status)
            );
        END LOOP;
    END IF;

    IF array_length(v_missing, 1) IS NULL THEN
        v_granted := true;
        v_verdict := 'ACCESS GRANTED';
    END IF;

    INSERT INTO public.site_gate_logs (
        inspector_id,
        site_name,
        qr_code_hash,
        passport_id,
        access_granted,
        verdict,
        missing_compliance_details
    ) VALUES (
        auth.uid(),
        p_site_name,
        trim(p_qr_code_hash),
        v_passport.id,
        v_granted,
        v_verdict,
        to_jsonb(v_missing)
    );

    RETURN jsonb_build_object(
        'access_granted', v_granted,
        'verdict', v_verdict,
        'operator_name', v_operator_name,
        'valid_until', v_passport.valid_until,
        'missing_compliance_details', to_jsonb(v_missing),
        'checked_at', timezone('utc'::text, now())
    );
END;
$$;
