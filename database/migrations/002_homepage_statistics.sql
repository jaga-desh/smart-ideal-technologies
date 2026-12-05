-- Add optional, administrator-managed homepage statistics to the existing company profile.
-- Existing profile data is preserved; null values remain unpublished until an admin saves figures.
ALTER TABLE company_profile
  ADD COLUMN years_in_operation INT UNSIGNED NULL,
  ADD COLUMN projects_delivered INT UNSIGNED NULL,
  ADD COLUMN clients_supported INT UNSIGNED NULL;
