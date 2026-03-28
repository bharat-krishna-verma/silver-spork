/**
 * User Model
 * 
 * PostgreSQL table schema for storing user data synced from Clerk.
 */

export interface User {
    id: number;
    clerk_id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    created_at: Date;
    updated_at: Date;
}

/**
 * SQL Schema for users table
 * 
 * Run this in your PostgreSQL database to create the users table:
 */
export const USER_TABLE_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  clerk_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on clerk_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id);

-- Create index on email for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
`;

/**
 * Example: Pipelines table with user relationship
 */
export const PIPELINES_TABLE_SCHEMA = `
CREATE TABLE IF NOT EXISTS pipelines (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  repository VARCHAR(500) NOT NULL,
  branch VARCHAR(100) DEFAULT 'main',
  status VARCHAR(50) DEFAULT 'pending',
  commit_hash VARCHAR(40),
  duration INTEGER, -- in seconds
  logs TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_pipelines_user_id ON pipelines(user_id);

-- Create index on status for filtering
CREATE INDEX IF NOT EXISTS idx_pipelines_status ON pipelines(status);
`;
