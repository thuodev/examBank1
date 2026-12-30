-- Migrate departments and courses to the 11 official schools of MMUST
-- Safe and idempotent to run on an existing ExamBank database.

BEGIN;

-- 1. Upsert the 11 official MMUST schools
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

-- 2. Reassign courses from legacy seed schools to the matching MMUST schools
UPDATE courses
SET department_id = (SELECT id FROM departments WHERE code = 'SEBE')
WHERE department_id IN (SELECT id FROM departments WHERE code = 'SOE');

UPDATE courses
SET department_id = (SELECT id FROM departments WHERE code = 'SONAS')
WHERE department_id IN (SELECT id FROM departments WHERE code IN ('SPS', 'SBS'));

-- Old seed mapped SOM to "School of Mathematics"; in MMUST, SOM is School of Medicine
-- and Mathematics courses belong to SONAS.
UPDATE courses
SET department_id = (SELECT id FROM departments WHERE code = 'SONAS')
WHERE department_id = (SELECT id FROM departments WHERE code = 'SOM')
  AND code_normalized IN ('MAT101', 'MAT102', 'MAT201');

-- 3. Reassign users from legacy seed schools to the matching MMUST schools
UPDATE users
SET department_id = (SELECT id FROM departments WHERE code = 'SEBE')
WHERE department_id IN (SELECT id FROM departments WHERE code = 'SOE');

UPDATE users
SET department_id = (SELECT id FROM departments WHERE code = 'SONAS')
WHERE department_id IN (SELECT id FROM departments WHERE code IN ('SPS', 'SBS'));

-- 4. Remove legacy placeholder schools if nothing references them
DELETE FROM departments d
WHERE d.code IN ('SOE', 'SPS', 'SBS')
  AND NOT EXISTS (SELECT 1 FROM courses c WHERE c.department_id = d.id)
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.department_id = d.id);

-- 5. Seed courses for all 11 MMUST schools
INSERT INTO courses (department_id, code, title) VALUES
    -- SAVET: School of Agriculture, Veterinary Sciences and Technology
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'AGR 101', 'Introduction to Agriculture and Biotechnology'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'AGR 201', 'Crop Production and Management'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'AGB 201', 'Agribusiness Management and Marketing'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'AGE 201', 'Agricultural Economics and Resource Management'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'ANP 201', 'Animal Production and Processing'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'FAQ 201', 'Fisheries and Aquaculture'),
    ((SELECT id FROM departments WHERE code = 'SAVET'), 'FPT 201', 'Food Processing Technology'),

    -- SASS: School of Arts and Social Sciences
    ((SELECT id FROM departments WHERE code = 'SASS'), 'JMC 101', 'Introduction to Journalism and Mass Communication'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'JMC 201', 'Media Law and Ethics'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'CRM 101', 'Introduction to Criminology and Criminal Justice'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'SWK 101', 'Introduction to Social Work'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'GEO 101', 'Physical Geography'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'LIT 101', 'Introduction to Literary Genres'),
    ((SELECT id FROM departments WHERE code = 'SASS'), 'KIS 101', 'Introduction to Kiswahili Language and Linguistics'),

    -- SOBE: School of Business and Economics
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BCA 101', 'Fundamentals of Accounting I'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BCA 201', 'Intermediate Accounting'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BBM 101', 'Principles of Management'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BFN 201', 'Business Finance'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BMK 201', 'Principles of Marketing'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'BHR 201', 'Human Resource Management'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'ECO 101', 'Introduction to Microeconomics'),
    ((SELECT id FROM departments WHERE code = 'SOBE'), 'ECO 102', 'Introduction to Macroeconomics'),

    -- SCI: School of Computing and Informatics
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSC 201', 'Introduction to Programming'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSC-202', 'Data Structures and Algorithms'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSC 301', 'Database Systems'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSC 302', 'Operating Systems'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSC 401', 'Software Engineering'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BCS 110', 'Fundamentals of Computing'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BCS 210', 'Object-Oriented Programming'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BIT 101', 'Introduction to Information Technology'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BIT 201', 'Web Application Development'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'BIT 301', 'Computer Networks'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'CSF 201', 'Introduction to Computer Security and Forensics'),
    ((SELECT id FROM departments WHERE code = 'SCI'), 'ISK 201', 'Information Systems and Knowledge Management'),

    -- SDMHA: School of Disaster Management and Humanitarian Assistance
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'DMH 101', 'Introduction to Disaster Management'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'DMH 201', 'Disaster Mitigation and Sustainable Development'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'DID 201', 'Disaster Management and International Diplomacy'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'CRH 201', 'Conflict Resolution and Humanitarian Assistance'),
    ((SELECT id FROM departments WHERE code = 'SDMHA'), 'EMH 201', 'Emergency Management and Humanitarian Response'),

    -- SEDU: School of Education
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'EDU 101', 'Introduction to Education'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'EDU 201', 'Educational Psychology'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'EDU 202', 'Curriculum Development'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'EDU 301', 'Educational Research Methods'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'ECE 101', 'Foundations of Early Childhood Education'),
    ((SELECT id FROM departments WHERE code = 'SEDU'), 'TED 201', 'Workshop Practice and Technology Education'),

    -- SEBE: School of Engineering and the Built Environment
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'CSE 201', 'Engineering Mechanics and Structures'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'CSE 301', 'Civil and Structural Engineering Design'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'EEE 201', 'Circuit Analysis'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'EEE 202', 'Digital Electronics'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'MIE 201', 'Engineering Thermodynamics'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'MIE 301', 'Fluid Mechanics'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'GIS 201', 'Geospatial Information Science'),
    ((SELECT id FROM departments WHERE code = 'SEBE'), 'REN 201', 'Renewable Energy Systems'),

    -- SOM: School of Medicine
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 101', 'Human Anatomy'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 102', 'Medical Physiology'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 201', 'Medical Biochemistry'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 202', 'General Pathology'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 301', 'Clinical Pharmacology'),
    ((SELECT id FROM departments WHERE code = 'SOM'), 'MED 302', 'Medical Microbiology'),

    -- SONAS: School of Natural Sciences
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'MAT 101', 'Calculus I'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'MAT 102', 'Calculus II'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'MAT 201', 'Linear Algebra'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'STA 101', 'Introduction to Probability and Statistics'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'PHY 101', 'General Physics I'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'PHY 102', 'General Physics II'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'CHE 101', 'General Chemistry I'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'CHE 201', 'Organic Chemistry'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BIO 101', 'Cell Biology'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BIO 102', 'Genetics'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'BCH 201', 'General Biochemistry'),
    ((SELECT id FROM departments WHERE code = 'SONAS'), 'ENV 101', 'Introduction to Environmental Science'),

    -- SONMAPS: School of Nursing, Midwifery and Paramedical Sciences
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'NUR 101', 'Fundamentals of Nursing'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'NUR 201', 'Medical-Surgical Nursing'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'NUR 301', 'Community Health Nursing'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'MID 201', 'Introduction to Midwifery'),
    ((SELECT id FROM departments WHERE code = 'SONMAPS'), 'PAR 201', 'Emergency Medical Care and Paramedic Practice'),

    -- SPHBST: School of Public Health, Biomedical Sciences and Technology
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'PHB 101', 'Introduction to Public Health'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'CHD 201', 'Community Health and Development'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'MLS 201', 'Clinical Chemistry and Laboratory Techniques'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'HND 201', 'Human Nutrition and Dietetics'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'HPS 201', 'Health Promotion and Sports Sciences'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'OPT 201', 'Introduction to Optometry and Vision Sciences'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'EPB 201', 'Epidemiology and Biostatistics'),
    ((SELECT id FROM departments WHERE code = 'SPHBST'), 'PHT 201', 'Fundamentals of Physiotherapy')
ON CONFLICT (code_normalized) DO NOTHING;

COMMIT;
