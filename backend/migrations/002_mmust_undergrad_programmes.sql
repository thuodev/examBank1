-- Replace placeholder unit codes with MMUST's undergraduate (Bachelor's) programmes
-- across all 11 official academic schools.
-- Safely migrates existing papers and requests without deleting any records.

BEGIN;

-- 1. Ensure all 11 official MMUST schools exist with exact official names
INSERT INTO departments (name, code) VALUES
    ('School of Agriculture, Veterinary Sciences and Technology', 'SAVET'),
    ('School of Arts and Social Sciences', 'SASS'),
    ('School of Business and Economics', 'SOBE'),
    ('School of Computing and Informatics', 'SCI'),
    ('School of Disaster Management and Humanitarian Assistance', 'SDMHA'),
    ('School of Education', 'SEDU'),
    ('School of Engineering and the Built Environment', 'SEBE'),
    ('School of Medicine', 'SOM'),
    ('School of Natural Sciences', 'SONAS'),
    ('School of Nursing, Midwifery and Paramedical Sciences', 'SONMAPS'),
    ('School of Public Health, Biomedical Sciences and Technology', 'SPHBST')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name;

-- 2. Upsert all undergraduate (Bachelor's) programmes by school
INSERT INTO courses (department_id, code, title) VALUES
    -- SAVET: School of Agriculture, Veterinary Sciences and Technology
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSABM', 'Bachelor of Science in Agribusiness Management and Marketing'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSAER', 'Bachelor of Science in Agricultural Economics and Resource Management'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSAEE', 'Bachelor of Science in Agricultural Education and Extension'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSABT', 'Bachelor of Science in Agriculture and Biotechnology'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSAPP', 'Bachelor of Science in Animal Production and Processing'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSFAQ', 'Bachelor of Science in Fisheries and Aquaculture'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSFPT', 'Bachelor of Science in Food Processing Technology'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'BSSAT', 'Bachelor of Science in Sugar and Agro-processing Technology'),

    -- SASS: School of Arts and Social Sciences
    ((SELECT id FROM departments WHERE code = 'SASS'), 'BSJMC', 'Bachelor of Science in Journalism and Mass Communication'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'BACCC', 'Bachelor of Arts in Criminology and Criminal Justice'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'BASWK', 'Bachelor of Arts in Social Work and Community Development'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'BAGEO', 'Bachelor of Arts in Geography'),

    -- SOBE: School of Business and Economics
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BCOM', 'Bachelor of Commerce'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BECON', 'Bachelor of Economics'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BECST', 'Bachelor of Economics and Statistics'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BACC', 'Bachelor of Accounting'),

    -- SCI: School of Computing and Informatics
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BCS', 'Bachelor of Science in Computer Science'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BIT', 'Bachelor of Science in Information Technology'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BISKM', 'Bachelor of Science in Information Systems and Knowledge Management'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BCSF', 'Bachelor of Science in Computer Security and Forensics'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BTECS', 'Bachelor of Technology Education (Computer Studies)'),

    -- SDMHA: School of Disaster Management and Humanitarian Assistance
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BDMID', 'Bachelor of Disaster Management and International Diplomacy'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BCRHA', 'Bachelor of Conflict Resolution and Humanitarian Assistance'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BSEMH', 'Bachelor of Science in Emergency Management and Humanitarian Assistance'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BSDMS', 'Bachelor of Science in Disaster Mitigation and Sustainable Development'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BPS', 'Bachelor of Peace Studies'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'BSGIS', 'Bachelor of Science in Geospatial Information Science'),

    -- SEDU: School of Education
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BEDS', 'Bachelor of Education (Science)'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BEDA', 'Bachelor of Education (Arts)'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BEDF', 'Bachelor of Education (French)'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BECE', 'Bachelor of Education in Early Childhood Education'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BSNE', 'Bachelor of Education in Special Needs Education'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BPE', 'Bachelor of Physical Education'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'BCPSY', 'Bachelor of Counseling Psychology'),

    -- SEBE: School of Engineering and the Built Environment
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BSCSE', 'Bachelor of Science in Civil and Structural Engineering'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BSECE', 'Bachelor of Science in Electrical and Communication Engineering'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BSMIE', 'Bachelor of Science in Mechanical and Industrial Engineering'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BSREN', 'Bachelor of Science in Renewable Energy'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BSBC', 'Bachelor of Science in Building Construction'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BTECE', 'Bachelor of Technology Education (Civil Engineering)'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BTEEE', 'Bachelor of Technology Education (Electrical Engineering)'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BTEME', 'Bachelor of Technology Education (Mechanical Engineering)'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'BTEBC', 'Bachelor of Technology Education (Building Construction)'),

    -- SOM: School of Medicine
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MBCHB', 'Bachelor of Medicine and Bachelor of Surgery (MBChB)'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'BCMS', 'Bachelor of Science in Clinical Medicine, Surgery and Community Health'),

    -- SONAS: School of Natural Sciences
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSMAT', 'Bachelor of Science in Pure and Applied Mathematics'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSMIT', 'Bachelor of Science in Mathematics with Information Technology'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSSTA', 'Bachelor of Science in Applied Statistics with Information Technology'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSPHY', 'Bachelor of Science in Physics with Appropriate Technology'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSCHE', 'Bachelor of Science in Chemistry'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSICH', 'Bachelor of Science in Industrial Chemistry'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSBIO', 'Bachelor of Science in Biological Sciences (Applied Biology)'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSBCH', 'Bachelor of Science in Biochemistry'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSMBB', 'Bachelor of Science in Molecular Biology and Biotechnology'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BSENV', 'Bachelor of Science in Environmental Science and Natural Resources Management'),

    -- SONMAPS: School of Nursing, Midwifery and Paramedical Sciences
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'BSN', 'Bachelor of Science in Nursing (Direct Entry)'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'BSNU', 'Bachelor of Science in Nursing (Upgrading)'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'BSMID', 'Bachelor of Science in Midwifery'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'BSPAR', 'Bachelor of Science in Paramedical Science'),

    -- SPHBST: School of Public Health, Biomedical Sciences and Technology
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSOPT', 'Bachelor of Science in Optometry and Vision Sciences'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSMLS', 'Bachelor of Science in Medical Laboratory Sciences'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSHPS', 'Bachelor of Science in Health Promotion and Sports Sciences'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSCHD', 'Bachelor of Science in Community Health and Development'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSHND', 'Bachelor of Science in Human Nutrition and Dietetics'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSMBT', 'Bachelor of Science in Medical Biotechnology'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSEPB', 'Bachelor of Science in Medical Epidemiology and Biostatistics'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSPHT', 'Bachelor of Science in Physiotherapy'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'BSEOH', 'Bachelor of Science in Environmental Health and Occupational Safety')
ON CONFLICT (code_normalized) DO UPDATE SET
    department_id = EXCLUDED.department_id,
    code = EXCLUDED.code,
    title = EXCLUDED.title;

-- 3. Move existing papers and requests from legacy placeholder unit codes to matching programmes
UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BCS')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('CSC201', 'CSC202', 'CSC301', 'CSC302', 'CSC401', 'BCS110', 'BCS210'));

UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BIT')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('BIT101', 'BIT201', 'BIT301'));

UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSMAT')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('MAT101', 'MAT102', 'MAT201'));

UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSPHY')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('PHY101', 'PHY102'));

UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSBIO')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('BIO101', 'BIO102'));

UPDATE papers SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSECE')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('EEE201', 'EEE202'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BCS')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('CSC201', 'CSC202', 'CSC301', 'CSC302', 'CSC401', 'BCS110', 'BCS210'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BIT')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('BIT101', 'BIT201', 'BIT301'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSMAT')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('MAT101', 'MAT102', 'MAT201'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSPHY')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('PHY101', 'PHY102'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSBIO')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('BIO101', 'BIO102'));

UPDATE paper_requests SET course_id = (SELECT id FROM courses WHERE code_normalized = 'BSECE')
WHERE course_id IN (SELECT id FROM courses WHERE code_normalized IN ('EEE201', 'EEE202'));

-- 4. Delete placeholder unit-code rows only if no papers or requests still reference them
DELETE FROM courses c
WHERE c.code_normalized NOT IN (
    'BSABM', 'BSAER', 'BSAEE', 'BSABT', 'BSAPP', 'BSFAQ', 'BSFPT', 'BSSAT',
    'BSJMC', 'BACCC', 'BASWK', 'BAGEO',
    'BCOM', 'BECON', 'BECST', 'BACC',
    'BCS', 'BIT', 'BISKM', 'BCSF', 'BTECS',
    'BDMID', 'BCRHA', 'BSEMH', 'BSDMS', 'BPS', 'BSGIS',
    'BEDS', 'BEDA', 'BEDF', 'BECE', 'BSNE', 'BPE', 'BCPSY',
    'BSCSE', 'BSECE', 'BSMIE', 'BSREN', 'BSBC', 'BTECE', 'BTEEE', 'BTEME', 'BTEBC',
    'MBCHB', 'BCMS',
    'BSMAT', 'BSMIT', 'BSSTA', 'BSPHY', 'BSCHE', 'BSICH', 'BSBIO', 'BSBCH', 'BSMBB', 'BSENV',
    'BSN', 'BSNU', 'BSMID', 'BSPAR',
    'BSOPT', 'BSMLS', 'BSHPS', 'BSCHD', 'BSHND', 'BSMBT', 'BSEPB', 'BSPHT', 'BSEOH'
)
AND NOT EXISTS (SELECT 1 FROM papers p WHERE p.course_id = c.id)
AND NOT EXISTS (SELECT 1 FROM paper_requests r WHERE r.course_id = c.id);

-- 5. Clean up any legacy placeholder schools with no references
DELETE FROM departments d
WHERE d.code IN ('SOE', 'SPS', 'SBS')
  AND NOT EXISTS (SELECT 1 FROM courses c WHERE c.department_id = d.id)
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.department_id = d.id);

COMMIT;
