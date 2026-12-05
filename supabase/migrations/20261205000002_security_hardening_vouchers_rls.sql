-- ============================================================================
-- PATCH 20261205000002: VOUCHER REDEMPTION RPC & RLS TENANT HARDENING
-- ============================================================================

-- 1. Lock down training_vouchers RLS so ONLY the creator, the redeemer, or admin can view rows
DROP POLICY IF EXISTS "Pro/Enterprise creators and redeemers view vouchers" ON public.training_vouchers;
DROP POLICY IF EXISTS "Signed-in users redeem unredeemed vouchers" ON public.training_vouchers;

CREATE POLICY "Only voucher creator, redeemer, or admin can view voucher"
    ON public.training_vouchers FOR SELECT
    USING (
        auth.uid() = created_by
        OR auth.uid() = redeemed_by
        OR public.current_user_role() = 'admin'
    );

-- 2. Server-side atomic voucher redemption RPC (prevents browsing unredeemed codes)
CREATE OR REPLACE FUNCTION public.redeem_training_voucher(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_voucher public.training_vouchers%ROWTYPE;
    v_course_title TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required to redeem a voucher';
    END IF;

    SELECT * INTO v_voucher
    FROM public.training_vouchers
    WHERE UPPER(TRIM(code)) = UPPER(TRIM(p_code))
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invalid voucher code.'
        );
    END IF;

    IF v_voucher.is_redeemed THEN
        IF v_voucher.redeemed_by = auth.uid() THEN
            SELECT title INTO v_course_title FROM public.studio_courses WHERE id = v_voucher.course_id;
            RETURN jsonb_build_object(
                'success', true,
                'already_owned', true,
                'course_id', v_voucher.course_id,
                'course_title', v_course_title,
                'message', 'Voucher already redeemed on your account.'
            );
        END IF;

        RETURN jsonb_build_object(
            'success', false,
            'message', 'This voucher code has already been used.'
        );
    END IF;

    IF v_voucher.expires_at IS NOT NULL AND v_voucher.expires_at < timezone('utc'::text, now()) THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'This voucher code has expired.'
        );
    END IF;

    UPDATE public.training_vouchers
    SET is_redeemed = true,
        redeemed_by = auth.uid()
    WHERE id = v_voucher.id;

    SELECT title INTO v_course_title FROM public.studio_courses WHERE id = v_voucher.course_id;

    RETURN jsonb_build_object(
        'success', true,
        'already_owned', false,
        'course_id', v_voucher.course_id,
        'course_title', v_course_title,
        'message', 'Voucher redeemed successfully!'
    );
END;
$$;

-- 3. Server-side OHS Passport issuance RPC (enforces >= passing_threshold before issuing QR)
CREATE OR REPLACE FUNCTION public.claim_course_passport(p_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_course public.studio_courses%ROWTYPE;
    v_completion public.course_completions%ROWTYPE;
    v_passport public.osh_passports%ROWTYPE;
    v_qr_hash TEXT;
    v_valid_until DATE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required to claim an OHS Passport';
    END IF;

    SELECT * INTO v_course
    FROM public.studio_courses
    WHERE id = p_course_id AND is_published = true;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Published course not found';
    END IF;

    SELECT * INTO v_completion
    FROM public.course_completions
    WHERE user_id = auth.uid() AND course_id = p_course_id;

    IF NOT FOUND OR v_completion.score_percent < v_course.passing_threshold OR NOT v_completion.passed THEN
        RAISE EXCEPTION 'Passing score of at least % percent required before issuing passport', v_course.passing_threshold;
    END IF;

    SELECT * INTO v_passport
    FROM public.osh_passports
    WHERE operator_id = auth.uid()
      AND course_id = p_course_id
      AND is_active = true
      AND valid_until >= CURRENT_DATE
    LIMIT 1;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'passport_id', v_passport.id,
            'qr_code_hash', v_passport.qr_code_hash,
            'valid_until', v_passport.valid_until
        );
    END IF;

    v_qr_hash := 'TP-' || UPPER(SUBSTRING(replace(uuid_generate_v4()::text, '-', '') FROM 1 FOR 12));
    v_valid_until := CURRENT_DATE + v_course.validity_days;

    INSERT INTO public.osh_passports (
        operator_id,
        enterprise_id,
        course_id,
        qr_code_hash,
        is_active,
        valid_until
    ) VALUES (
        auth.uid(),
        v_course.author_id,
        p_course_id,
        v_qr_hash,
        true,
        v_valid_until
    )
    RETURNING * INTO v_passport;

    RETURN jsonb_build_object(
        'passport_id', v_passport.id,
        'qr_code_hash', v_passport.qr_code_hash,
        'valid_until', v_passport.valid_until
    );
END;
$$;

-- 4. Tighten cross-tenant Enterprise SELECT on osh_passports and site_gate_logs
DROP POLICY IF EXISTS "Operators and Enterprise inspect passports" ON public.osh_passports;
CREATE POLICY "Operators and issuing Enterprise inspect own passports"
    ON public.osh_passports FOR SELECT
    USING (
        auth.uid() = operator_id
        OR auth.uid() = enterprise_id
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Enterprise issues onboarding passports" ON public.osh_passports;
CREATE POLICY "Enterprise issues onboarding passports"
    ON public.osh_passports FOR INSERT
    WITH CHECK (
        (auth.uid() = enterprise_id AND public.current_user_tier() = 'enterprise')
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS "Enterprise and Admin read gate logs" ON public.site_gate_logs;
CREATE POLICY "Inspectors and Admin read own site gate logs"
    ON public.site_gate_logs FOR SELECT
    USING (
        auth.uid() = inspector_id
        OR public.current_user_role() = 'admin'
    );

-- 5. Prevent non-admin providers from self-verifying equipment or faking ratings on UPDATE
CREATE OR REPLACE FUNCTION public.protect_equipment_verification_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF public.current_user_role() IS DISTINCT FROM 'admin' THEN
        NEW.is_compliance_verified := OLD.is_compliance_verified;
        NEW.provider_rating := OLD.provider_rating;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_equipment_verification ON public.equipment_listings;
CREATE TRIGGER trg_protect_equipment_verification
    BEFORE UPDATE ON public.equipment_listings
    FOR EACH ROW EXECUTE FUNCTION public.protect_equipment_verification_fields();

-- 6. Lock RPC execution permissions strictly to authenticated users
REVOKE ALL ON FUNCTION public.redeem_training_voucher(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_training_voucher(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.claim_course_passport(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_course_passport(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.verify_site_gate_qr(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_site_gate_qr(TEXT, TEXT) TO authenticated;
