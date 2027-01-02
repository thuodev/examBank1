-- ExamBank Database Schema
-- Run this on Neon PostgreSQL

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Departments table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'moderator', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Courses table
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    code_normalized TEXT GENERATED ALWAYS AS (upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'))) STORED UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Papers table
CREATE TABLE papers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INT NOT NULL CHECK (year >= 2000 AND year <= EXTRACT(YEAR FROM now())::INT + 1),
    exam_type TEXT NOT NULL CHECK (exam_type IN ('CAT', 'Main', 'Supplementary', 'Other')),
    has_solutions BOOLEAN NOT NULL DEFAULT FALSE,
    file_key TEXT NOT NULL UNIQUE,
    file_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'flagged', 'removed')),
    download_count INT NOT NULL DEFAULT 0,
    upvote_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Paper votes (composite primary key)
CREATE TABLE paper_votes (
    paper_id UUID NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (paper_id, user_id)
);

-- Paper requests table
CREATE TABLE paper_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INT NOT NULL CHECK (year >= 2000 AND year <= EXTRACT(YEAR FROM now())::INT + 1),
    exam_type TEXT NOT NULL CHECK (exam_type IN ('CAT', 'Main', 'Supplementary', 'Other')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
    fulfilled_paper_id UUID REFERENCES papers(id) ON DELETE SET NULL,
    upvote_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Request votes (composite primary key)
CREATE TABLE request_votes (
    request_id UUID NOT NULL REFERENCES paper_requests(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (request_id, user_id)
);

-- Paper reports table
CREATE TABLE paper_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    paper_id UUID NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (paper_id, reporter_id)
);

-- Indexes for performance
CREATE INDEX idx_papers_course_id ON papers(course_id);
CREATE INDEX idx_papers_uploader_id ON papers(uploader_id);
CREATE INDEX idx_papers_status ON papers(status);
CREATE INDEX idx_papers_year ON papers(year);
CREATE INDEX idx_papers_file_hash ON papers(file_hash);
CREATE INDEX idx_paper_requests_course_id ON paper_requests(course_id);
CREATE INDEX idx_paper_requests_requester_id ON paper_requests(requester_id);
CREATE INDEX idx_paper_requests_status ON paper_requests(status);
CREATE INDEX idx_paper_reports_paper_id ON paper_reports(paper_id);
CREATE INDEX idx_paper_reports_resolved ON paper_reports(resolved);
CREATE INDEX idx_courses_department_id ON courses(department_id);
CREATE INDEX idx_courses_code_normalized ON courses(code_normalized);
CREATE INDEX idx_users_department_id ON users(department_id);
CREATE INDEX idx_users_email ON users(email);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_papers_updated_at BEFORE UPDATE ON papers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_paper_requests_updated_at BEFORE UPDATE ON paper_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: increment paper upvote_count
CREATE OR REPLACE FUNCTION increment_paper_upvote()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE papers SET upvote_count = upvote_count + 1 WHERE id = NEW.paper_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_increment_paper_upvote
AFTER INSERT ON paper_votes
FOR EACH ROW EXECUTE FUNCTION increment_paper_upvote();

-- Trigger: decrement paper upvote_count
CREATE OR REPLACE FUNCTION decrement_paper_upvote()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE papers SET upvote_count = upvote_count - 1 WHERE id = OLD.paper_id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_decrement_paper_upvote
AFTER DELETE ON paper_votes
FOR EACH ROW EXECUTE FUNCTION decrement_paper_upvote();

-- Trigger: increment request upvote_count
CREATE OR REPLACE FUNCTION increment_request_upvote()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE paper_requests SET upvote_count = upvote_count + 1 WHERE id = NEW.request_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_increment_request_upvote
AFTER INSERT ON request_votes
FOR EACH ROW EXECUTE FUNCTION increment_request_upvote();

-- Trigger: decrement request upvote_count
CREATE OR REPLACE FUNCTION decrement_request_upvote()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE paper_requests SET upvote_count = upvote_count - 1 WHERE id = OLD.request_id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_decrement_request_upvote
AFTER DELETE ON request_votes
FOR EACH ROW EXECUTE FUNCTION decrement_request_upvote();

-- Trigger: auto-flag paper at 3 unresolved reports
CREATE OR REPLACE FUNCTION check_paper_reports()
RETURNS TRIGGER AS $$
DECLARE
    unresolved_count INT;
BEGIN
    IF NEW.resolved = FALSE THEN
        SELECT COUNT(*) INTO unresolved_count
        FROM paper_reports
        WHERE paper_id = NEW.paper_id AND resolved = FALSE;

        IF unresolved_count >= 3 THEN
            UPDATE papers SET status = 'flagged' WHERE id = NEW.paper_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_paper_reports
AFTER INSERT OR UPDATE ON paper_reports
FOR EACH ROW EXECUTE FUNCTION check_paper_reports();

-- Trigger: update request status when fulfilled
CREATE OR REPLACE FUNCTION update_request_on_fulfill()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.fulfilled_paper_id IS NOT NULL AND OLD.fulfilled_paper_id IS NULL THEN
        NEW.status = 'fulfilled';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_request_on_fulfill
BEFORE UPDATE ON paper_requests
FOR EACH ROW EXECUTE FUNCTION update_request_on_fulfill();

-- Password reset tokens table (stores SHA-256 hashes only)
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_token_hash ON password_reset_tokens(token_hash);
CREATE INDEX idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);