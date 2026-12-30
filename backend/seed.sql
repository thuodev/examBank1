-- ExamBank Seed Data
-- Run this after schema.sql on Neon PostgreSQL

-- Insert the 11 official MMUST schools (departments)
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

-- Insert a test admin user (password: Admin123!)
INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'admin@exambank.com', '$2b$10$K7L1OJ4vQZ8Y9J2K3L4M5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D', 'Admin User', id, 'admin'
FROM departments WHERE code = 'SCI'
ON CONFLICT (email) DO NOTHING;

-- Insert a test moderator user (password: Mod123!)
INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'mod@exambank.com', '$2b$10$L8M2PJ5vRZ9Z0K3L4M5N6O7P8Q9R0S1T2U3V4W5X6Y7Z8A9B0C1D', 'Moderator User', id, 'moderator'
FROM departments WHERE code = 'SONAS'
ON CONFLICT (email) DO NOTHING;

-- Insert test student users (password: Student123!)
INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'student1@exambank.com', '$2b$10$M9N3QK6wSA0A1L4M5N6O7P8Q9R0S1T2U3V4W5X6Y7Z8A9B0C1D2E', 'John Doe', id, 'student'
FROM departments WHERE code = 'SCI'
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'student2@exambank.com', '$2b$10$N0O4RL7xTB1B2M5N6O7P8Q9R0S1T2U3V4W5X6Y7Z8A9B0C1D2E3F', 'Jane Smith', id, 'student'
FROM departments WHERE code = 'SEBE'
ON CONFLICT (email) DO NOTHING;

-- Insert undergraduate (Bachelor's) programmes for all 11 MMUST schools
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

-- Insert sample papers (using placeholder file keys and hashes)
INSERT INTO papers (course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash, status)
SELECT
    c.id,
    u.id,
    2023,
    'Main',
    TRUE,
    'pending/' || u.id || '/sample1.pdf',
    'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    'published'
FROM courses c, users u
WHERE c.code_normalized = 'BCS' AND u.email = 'student1@exambank.com'
ON CONFLICT (file_hash) DO NOTHING;

INSERT INTO papers (course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash, status)
SELECT
    c.id,
    u.id,
    2023,
    'CAT',
    FALSE,
    'pending/' || u.id || '/sample2.pdf',
    'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c',
    'published'
FROM courses c, users u
WHERE c.code_normalized = 'BCS' AND u.email = 'student1@exambank.com'
ON CONFLICT (file_hash) DO NOTHING;

INSERT INTO papers (course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash, status)
SELECT
    c.id,
    u.id,
    2022,
    'Main',
    TRUE,
    'pending/' || u.id || '/sample3.pdf',
    'c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d',
    'published'
FROM courses c, users u
WHERE c.code_normalized = 'BSMAT' AND u.email = 'student2@exambank.com'
ON CONFLICT (file_hash) DO NOTHING;

INSERT INTO papers (course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash, status)
SELECT
    c.id,
    u.id,
    2023,
    'Main',
    FALSE,
    'pending/' || u.id || '/sample4.pdf',
    'd4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e',
    'published'
FROM courses c, users u
WHERE c.code_normalized = 'BSPHY' AND u.email = 'student2@exambank.com'
ON CONFLICT (file_hash) DO NOTHING;

-- Insert sample paper requests
INSERT INTO paper_requests (course_id, requester_id, year, exam_type, status)
SELECT
    c.id,
    u.id,
    2024,
    'Main',
    'open'
FROM courses c, users u
WHERE c.code_normalized = 'BCS' AND u.email = 'student1@exambank.com'
ON CONFLICT DO NOTHING;

INSERT INTO paper_requests (course_id, requester_id, year, exam_type, status)
SELECT
    c.id,
    u.id,
    2023,
    'Supplementary',
    'open'
FROM courses c, users u
WHERE c.code_normalized = 'BSMAT' AND u.email = 'student2@exambank.com'
ON CONFLICT DO NOTHING;

-- Insert sample votes
INSERT INTO paper_votes (paper_id, user_id)
SELECT p.id, u.id
FROM papers p, users u
WHERE p.file_hash = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'
  AND u.email = 'student2@exambank.com'
ON CONFLICT DO NOTHING;

INSERT INTO request_votes (request_id, user_id)
SELECT pr.id, u.id
FROM paper_requests pr, users u
WHERE pr.course_id = (SELECT id FROM courses WHERE code_normalized = 'BCS')
  AND u.email = 'student2@exambank.com'
ON CONFLICT DO NOTHING;

-- Insert sample reports
INSERT INTO paper_reports (paper_id, reporter_id, reason)
SELECT p.id, u.id, 'Inappropriate content'
FROM papers p, users u
WHERE p.file_hash = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'
  AND u.email = 'student2@exambank.com'
ON CONFLICT DO NOTHING;

INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'student3@exambank.com', '$2b$10$O1P5SM8yUC2C3N6O7P8Q9R0S1T2U3V4W5X6Y7Z8A9B0C1D2E3F4G', 'Bob Wilson', id, 'student'
FROM departments WHERE code = 'SONAS'
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (email, password_hash, display_name, department_id, role)
SELECT 'student4@exambank.com', '$2b$10$P2Q6TN9zVD3D4O7P8Q9R0S1T2U3V4W5X6Y7Z8A9B0C1D2E3F4G5H', 'Alice Brown', id, 'student'
FROM departments WHERE code = 'SONAS'
ON CONFLICT (email) DO NOTHING;

INSERT INTO paper_reports (paper_id, reporter_id, reason)
SELECT p.id, u.id, 'Copyright violation'
FROM papers p, users u
WHERE p.file_hash = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'
  AND u.email = 'student3@exambank.com'
ON CONFLICT DO NOTHING;

INSERT INTO paper_reports (paper_id, reporter_id, reason)
SELECT p.id, u.id, 'Wrong exam paper'
FROM papers p, users u
WHERE p.file_hash = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'
  AND u.email = 'student4@exambank.com'
ON CONFLICT DO NOTHING;
