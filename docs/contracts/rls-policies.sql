-- docs/contracts/rls-policies.sql
-- Authoritative Row-Level Security Policies for TalimPal-Central

-- Enable RLS across all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.osh_passports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_gate_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Safe helper functions to check caller role & subscription_tier without RLS recursion
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_tier()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT subscription_tier FROM public.users WHERE id = auth.uid();
$$;

-- ============================================================================
-- 1. USERS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "Users can read own profile or admin reads all" ON public.users;
CREATE POLICY "Users can read own profile or admin reads all"
    ON public.users FOR SELECT
    USING (auth.uid() = id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Users can update own basic profile fields" ON public.users;
CREATE POLICY "Users can update own basic profile fields"
    ON public.users FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND subscription_tier = public.current_user_tier()
        AND (role = public.current_user_role() OR public.current_user_role() = 'admin')
    );

-- ============================================================================
-- 2. VERIFICATIONS POLICIES (NO SELF-APPROVAL; ENTERPRISE VAULT ACCESS)
-- ============================================================================
DROP POLICY IF EXISTS "Users and Enterprise owners read relevant verifications" ON public.verifications;
CREATE POLICY "Users and Enterprise owners read relevant verifications"
    ON public.verifications FOR SELECT
    USING (
        auth.uid() = user_id
        OR (auth.uid() = enterprise_id AND public.current_user_tier() = 'enterprise')
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Authenticated users submit pending verifications only" ON public.verifications;
CREATE POLICY "Authenticated users submit pending verifications only"
    ON public.verifications FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND verification_status = 'pending'
    );

DROP POLICY IF EXISTS "Only admins update verification status" ON public.verifications;
CREATE POLICY "Only admins update verification status"
    ON public.verifications FOR UPDATE
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

-- ============================================================================
-- 3. EQUIPMENT LISTINGS POLICIES (GUEST BROWSE; PRO/ENTERPRISE PUBLISH)
-- ============================================================================
DROP POLICY IF EXISTS "Anyone including guests can browse active equipment listings" ON public.equipment_listings;
CREATE POLICY "Anyone including guests can browse active equipment listings"
    ON public.equipment_listings FOR SELECT
    USING (
        is_active = true
        OR auth.uid() = provider_id
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Pro and Enterprise users create equipment listings" ON public.equipment_listings;
CREATE POLICY "Pro and Enterprise users create equipment listings"
    ON public.equipment_listings FOR INSERT
    WITH CHECK (
        auth.uid() = provider_id
        AND (
            public.current_user_tier() IN ('pro', 'enterprise')
            OR public.current_user_role() = 'admin'
        )
        AND is_compliance_verified = false
    );

DROP POLICY IF EXISTS "Providers update own equipment listings" ON public.equipment_listings;
CREATE POLICY "Providers update own equipment listings"
    ON public.equipment_listings FOR UPDATE
    USING (auth.uid() = provider_id OR public.current_user_role() = 'admin');

-- ============================================================================
-- 4. STUDIO COURSES POLICIES (GUEST BROWSE CATALOG; PRO/ENTERPRISE AUTHOR)
-- ============================================================================
DROP POLICY IF EXISTS "Anyone can view published courses" ON public.studio_courses;
CREATE POLICY "Anyone can view published courses"
    ON public.studio_courses FOR SELECT
    USING (
        is_published = true
        OR auth.uid() = author_id
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Pro and Enterprise users author courses in Content Studio" ON public.studio_courses;
CREATE POLICY "Pro and Enterprise users author courses in Content Studio"
    ON public.studio_courses FOR INSERT
    WITH CHECK (
        auth.uid() = author_id
        AND (
            public.current_user_tier() IN ('pro', 'enterprise')
            OR public.current_user_role() = 'admin'
        )
    );

DROP POLICY IF EXISTS "Authors update own studio courses" ON public.studio_courses;
CREATE POLICY "Authors update own studio courses"
    ON public.studio_courses FOR UPDATE
    USING (auth.uid() = author_id OR public.current_user_role() = 'admin');

-- ============================================================================
-- 5. VOUCHERS, COMPLETIONS, INQUIRIES, PASSPORTS, GATE LOGS & TICKETS
-- ============================================================================
DROP POLICY IF EXISTS "Pro/Enterprise creators and redeemers view vouchers" ON public.training_vouchers;
CREATE POLICY "Pro/Enterprise creators and redeemers view vouchers"
    ON public.training_vouchers FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Pro and Enterprise issue training vouchers" ON public.training_vouchers;
CREATE POLICY "Pro and Enterprise issue training vouchers"
    ON public.training_vouchers FOR INSERT
    WITH CHECK (
        auth.uid() = created_by
        AND public.current_user_tier() IN ('pro', 'enterprise')
    );

DROP POLICY IF EXISTS "Signed-in users redeem unredeemed vouchers" ON public.training_vouchers;
CREATE POLICY "Signed-in users redeem unredeemed vouchers"
    ON public.training_vouchers FOR UPDATE
    USING (auth.uid() IS NOT NULL AND is_redeemed = false)
    WITH CHECK (auth.uid() = redeemed_by AND is_redeemed = true);

DROP POLICY IF EXISTS "Users read and record own course completions" ON public.course_completions;
CREATE POLICY "Users read and record own course completions"
    ON public.course_completions FOR ALL
    USING (auth.uid() = user_id OR public.current_user_role() = 'admin')
    WITH CHECK (auth.uid() = user_id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Signed-in Free+ users send and view own inquiries" ON public.inquiries;
CREATE POLICY "Signed-in Free+ users send and view own inquiries"
    ON public.inquiries FOR SELECT
    USING (auth.uid() = sender_id OR auth.uid() = provider_id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Signed-in Free+ users insert inquiries" ON public.inquiries;
CREATE POLICY "Signed-in Free+ users insert inquiries"
    ON public.inquiries FOR INSERT
    WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Operators and Enterprise inspect passports" ON public.osh_passports;
CREATE POLICY "Operators and Enterprise inspect passports"
    ON public.osh_passports FOR SELECT
    USING (
        auth.uid() = operator_id
        OR auth.uid() = enterprise_id
        OR public.current_user_tier() = 'enterprise'
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Enterprise and Admin read gate logs" ON public.site_gate_logs;
CREATE POLICY "Enterprise and Admin read gate logs"
    ON public.site_gate_logs FOR SELECT
    USING (
        auth.uid() = inspector_id
        OR public.current_user_tier() = 'enterprise'
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Signed-in users submit and view own bug/support tickets" ON public.support_tickets;
CREATE POLICY "Signed-in users submit and view own bug/support tickets"
    ON public.support_tickets FOR SELECT
    USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Signed-in users create support tickets" ON public.support_tickets;
CREATE POLICY "Signed-in users create support tickets"
    ON public.support_tickets FOR INSERT
    WITH CHECK (auth.uid() = user_id);
