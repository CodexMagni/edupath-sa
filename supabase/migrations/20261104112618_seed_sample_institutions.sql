-- ============================================================
-- EduPath SA – Sample Institution Data
-- Migration: Seed Sample Institutions
-- Description: Populate initial sample data for major South
-- African educational institutions
-- ============================================================

-- ============================================================
-- PUBLIC UNIVERSITIES (9)
-- ============================================================

-- 1. University of Cape Town (UCT)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Cape Town',
  'Public University',
  'Western Cape',
  'Cape Town',
  'https://www.uct.ac.za',
  'info@uct.ac.za',
  '+27 21 650 5111',
  'The oldest university in South Africa, consistently ranked as the top university in Africa.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

--UCT Main Campus
INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of Cape Town'),
  'Main Campus',
  'Western Cape',
  'Cape Town',
  'University of Cape Town, Private Bag X3, Rondebosch, Cape Town, 7701'
) ON CONFLICT DO NOTHING;

-- 2. University of the Witwatersrand (Wits)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of the Witwatersrand',
  'Public University',
  'Gauteng',
  'Johannesburg',
  'https://www.wits.ac.za',
  'info@wits.ac.za',
  '+27 11 717 1111',
  'A leading research university in Johannesburg, known for academic excellence.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of the Witwatersrand'),
  'Main Campus',
  'Gauteng',
  'Johannesburg',
  'University of the Witwatersrand, 1 Houghton Drive, New Gardens, Johannesburg, 2050'
) ON CONFLICT DO NOTHING;

-- 3. Stellenbosch University (SU)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Stellenbosch University',
  'Public University',
  'Western Cape',
  'Stellenbosch',
  'https://www.sun.ac.za',
  'info@sun.ac.za',
  '+27 21 808 0000',
  'A research university with a strong focus on academic excellence and innovation.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'Stellenbosch University'),
  'Main Campus',
  'Western Cape',
  'Stellenbosch',
  'Stellenbosch University, Matieland, Stellenbosch, 7602'
) ON CONFLICT DO NOTHING;

-- 4. University of Pretoria (UP)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Pretoria',
  'Public University',
  'Gauteng',
  'Pretoria',
  'https://www.up.ac.za',
  'info@up.ac.za',
  '+27 12 420 1111',
  'A multi-campus university with a strong research focus and international reputation.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of Pretoria'),
  'Main Campus',
  'Gauteng',
  'Pretoria',
  'University of Pretoria, Private Bag X20, Hatfield, Pretoria, 0028'
) ON CONFLICT DO NOTHING;

-- 5. University of KwaZulu-Natal (UKZN)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of KwaZulu-Natal',
  'Public University',
  'KwaZulu-Natal',
  'Durban',
  'https://www.ukzn.ac.za',
  'info@ukzn.ac.za',
  '+27 31 260 1000',
  'A multi-campus university with campuses in Durban and Pietermaritzburg.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of KwaZulu-Natal'), 'Westville Campus', 'KwaZulu-Natal', 'Durban', 'University of KwaZulu-Natal, Westville, Durban, 4000'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of KwaZulu-Natal'), 'Pietermaritzburg Campus', 'KwaZulu-Natal', 'Pietermaritzburg', 'University of KwaZulu-Natal, Pietermaritzburg, 3209')
ON CONFLICT DO NOTHING;

-- 6. University of Johannesburg (UJ)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Johannesburg',
  'Public University',
  'Gauteng',
  'Johannesburg',
  'https://www.uj.ac.za',
  'info@uj.ac.za',
  '+27 11 559 4555',
  'A dynamic university with a focus on research, innovation, and community engagement.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of Johannesburg'), 'Kingsway Campus', 'Gauteng', 'Johannesburg', 'University of Johannesburg, Kingsway Campus, Auckland Park, Johannesburg, 2092'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of Johannesburg'), 'Fordsburg Campus', 'Gauteng', 'Johannesburg', 'University of Johannesburg, Fordsburg Campus, Fordsburg, Johannesburg, 2014')
ON CONFLICT DO NOTHING;

-- 7. North-West University (NWU)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'North-West University',
  'Public University',
  'North West',
  'Potchefstroom',
  'https://www.nwu.ac.za',
  'info@nwu.ac.za',
  '+27 18 299 2111',
  'A multi-campus university with campuses in Potchefstroom, Vanderbijlpark, and Mahikeng.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'North-West University'), 'Potchefstroom Campus', 'North West', 'Potchefstroom', 'North-West University, Potchefstroom, 2531'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'North-West University'), 'Vanderbijlpark Campus', 'Gauteng', 'Vanderbijlpark', 'North-West University, Vanderbijlpark, 1900'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'North-West University'), 'Mahikeng Campus', 'North West', 'Mahikeng', 'North-West University, Mahikeng, 2700')
ON CONFLICT DO NOTHING;

-- 8. University of the Free State (UFS)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of the Free State',
  'Public University',
  'Free State',
  'Bloemfontein',
  'https://www.uvfs.ac.za',
  'info@ufs.ac.za',
  '+27 51 507 4167',
  'A university with a strong focus on academic excellence and research.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of the Free State'), 'Bloemfontein Campus', 'Free State', 'Bloemfontein', 'University of the Free State, Bloemfontein, 9300'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of the Free State'), 'Qwaqwa Campus', 'Free State', 'Phuthaditjhaba', 'University of the Free State, Qwaqwa Campus, Phuthaditjhaba, 9866')
ON CONFLICT DO NOTHING;

-- 9. Walter Sisulu University (WSU)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Walter Sisulu University',
  'Public University',
  'Eastern Cape',
  'Mthatha',
  'https://www.wsun.ac.za',
  'info@wsun.ac.za',
  '+27 47 806 1000',
  'A university focused on producing graduates with practical skills and social responsibility.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'Walter Sisulu University'), 'Mthatha Campus', 'Eastern Cape', 'Mthatha', 'Walter Sisulu University, Mthatha, 5100'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'Walter Sisulu University'), 'Butterworth Campus', 'Eastern Cape', 'Butterworth', 'Walter Sisulu University, Butterworth Campus, Butterworth, 5105')
ON CONFLICT DO NOTHING;

-- ============================================================
-- ADDITIONAL PUBLIC INSTITUTIONS
-- ============================================================

-- 10. Rhodes University
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Rhodes University',
  'Public University',
  'Eastern Cape',
  'Grahamstown',
  'https://www.rhodes.ac.za',
  'info@rhodes.ac.za',
  '+27 46 603 8111',
  'A small, residential university known for academic excellence.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'Rhodes University'),
  'Main Campus',
  'Eastern Cape',
  'Grahamstown',
  'Rhodes University, Grahamstown, 6139'
) ON CONFLICT DO NOTHING;

-- 11. University of Venda (UNIVEN)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Venda',
  'Public University',
  'Limpopo',
  'Thohoyandou',
  'https://www.univen.ac.za',
  'info@univen.ac.za',
  '+27 15 932 9111',
  'A university serving the northern provinces of South Africa.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of Venda'),
  'Main Campus',
  'Limpopo',
  'Thohoyandou',
  'University of Venda, Thohoyandou, 0900'
) ON CONFLICT DO NOTHING;

-- 12. University of Zululand (UNIZULU)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Zululand',
  'Public University',
  'KwaZulu-Natal',
  'Kwamashu',
  'https://www.unizulu.ac.za',
  'info@unizulu.ac.za',
  '+27 39 977 2111',
  'A university serving the KwaZulu-Natal province.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of Zululand'),
  'Main Campus',
  'KwaZulu-Natal',
  'Kwamashu',
  'University of Zululand, Kwamashu, 4370'
) ON CONFLICT DO NOTHING;

-- 13. University of Limpopo (UL)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Limpopo',
  'Public University',
  'Limpopo',
  'Mankweng',
  'https://www.ul.ac.za',
  'info@ul.ac.za',
  '+27 15 268 3111',
  'A university serving the Limpopo province.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of Limpopo'), 'Mankweng Campus', 'Limpopo', 'Mankweng', 'University of Limpopo, Mankweng, 0700'),
  ((SELECT id FROM public.institutions WHERE institution_name = 'University of Limpopo'), 'Turfloop Campus', 'Limpopo', 'Mankweng', 'University of Limpopo, Turfloop Campus, Mankweng, 0700')
ON CONFLICT DO NOTHING;

-- 14. University of Mpumalanga (UMP)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'University of Mpumalanga',
  'Public University',
  'Mpumalanga',
  'Nelspruit',
  'https://www.ump.ac.za',
  'info@ump.ac.za',
  '+27 13 755 8111',
  'A young university serving the Mpumalanga province.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'University of Mpumalanga'),
  'Main Campus',
  'Mpumalanga',
  'Nelspruit',
  'University of Mpumalanga, Nelspruit, 1201'
) ON CONFLICT DO NOTHING;

-- 15. Sol Plaatje University (SPU)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Sol Plaatje University',
  'Public University',
  'Northern Cape',
  'Kimberley',
  'https://www.spu.ac.za',
  'info@spu.ac.za',
  '+27 53 486 1000',
  'A university serving the Northern Cape province.',
  'Accredited by SAQA, HPCSA, and various professional bodies',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

INSERT INTO public.campuses (
  institution_id, campus_name, province, city, address
) VALUES (
  (SELECT id FROM public.institutions WHERE institution_name = 'Sol Plaatje University'),
  'Main Campus',
  'Northern Cape',
  'Kimberley',
  'Sol Plaatje University, Kimberley, 8301'
) ON CONFLICT DO NOTHING;

-- ============================================================
-- PRIVATE UNIVERSITIES
-- ============================================================

-- 16. Stellenbosch Business School (part of SU but listed separately)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Stellenbosch Business School',
  'Private Higher Education Institution',
  'Western Cape',
  'Stellenbosch',
  'https://www.sbs.ac.za',
  'info@sbs.ac.za',
  '+27 21 808 3900',
  'A leading business school affiliated with Stellenbosch University.',
  'Accredited by SAQA, HGSA',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

-- 17. Regenesys Business School
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Regenesys Business School',
  'Private Higher Education Institution',
  'Gauteng',
  'Johannesburg',
  'https://www.regenesys.net',
  'info@regenesys.net',
  '+27 11 706 2000',
  'A private business school offering postgraduate qualifications.',
  'Accredited by SAQA, HGSA',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

-- 18. Boston University (South African Campus)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Boston City Campus & Business College',
  'Private College',
  'Gauteng',
  'Johannesburg',
  'https://www.boston.edu.za',
  'info@boston.edu.za',
  '+27 11 483 0200',
  'A private college offering business and IT qualifications.',
  'Accredited by SAQA, HGSA',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

-- ============================================================
-- TVET COLLEGES
-- ============================================================

-- 19. Central Western Cape TVET College
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Central Western Cape District College',
  'Public TVET College',
  'Western Cape',
  'Cape Town',
  'https://www.cwctx.ac.za',
  'info@cwctx.ac.za',
  '+27 21 555 0000',
  'A TVET college serving the Western Cape region.',
  'Accredited by SAQA, Umalusi',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

-- 20. Cape Peninsula University of Technology (CPUT)
INSERT INTO public.institutions (
  institution_name, institution_type, province, city,
  official_website, contact_email, contact_number,
  description, accreditation_information, verification_status, is_active
) VALUES (
  'Cape Peninsula University of Technology',
  'Public TVET College',
  'Western Cape',
  'Cape Town',
  'https://www.cput.ac.za',
  'info@cput.ac.za',
  '+27 21 959 6000',
  'A TVET college offering technology and vocational education.',
  'Accredited by SAQA, Umalusi',
  'verified',
  true
) ON CONFLICT (lower(institution_name)) DO NOTHING;

-- ============================================================
-- SEED COURSE CATEGORIES (if not already seeded)
-- ============================================================
-- This is already done in the main migration file
-- The 13 categories are:
-- - Humanities
-- - Social Sciences
-- - Business & Commerce
-- - Engineering & Technology
-- - Computer Science & IT
-- - Health Sciences
-- - Natural Sciences
-- - Education
-- - Law & Legal Studies
-- - Creative Arts
-- - Agriculture & Environmental Studies
-- - Tourism & Hospitality
-- - Vocational & Technical

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- SELECT COUNT(*) FROM public.institutions; -- Should be 20+
-- SELECT institution_type, COUNT(*) FROM public.institutions GROUP BY institution_type;
-- SELECT province, COUNT(*) FROM public.institutions GROUP BY province;
-- SELECT COUNT(*) FROM public.campuses; -- Should be 30+
-- SELECT COUNT(*) FROM public.course_categories; -- Should be 13
