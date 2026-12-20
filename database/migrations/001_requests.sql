BEGIN;
CREATE TABLE IF NOT EXISTS reading_list_requests (
  email varchar(254) PRIMARY KEY,
  locale varchar(2) NOT NULL CHECK (locale IN ('ar','en')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS book_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(254) NOT NULL,
  name varchar(100) NOT NULL,
  city varchar(100) NOT NULL,
  locale varchar(2) NOT NULL CHECK (locale IN ('ar','en')),
  titles jsonb NOT NULL CHECK (jsonb_typeof(titles)='array' AND jsonb_array_length(titles) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
