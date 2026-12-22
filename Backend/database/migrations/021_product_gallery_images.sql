-- 021_product_gallery_images.sql
-- Add multi-image gallery support (JSON array of image URLs) to dbo.products

IF COL_LENGTH('dbo.products', 'image_urls') IS NULL
BEGIN
  ALTER TABLE dbo.products ADD image_urls NVARCHAR(MAX) NULL;
END
GO

-- Backfill existing single image_url into image_urls JSON array
UPDATE dbo.products
SET image_urls = N'["' + REPLACE(REPLACE(image_url, N'\', N'\\'), N'"', N'\"') + N'"]'
WHERE image_url IS NOT NULL
  AND LTRIM(RTRIM(image_url)) <> N''
  AND (image_urls IS NULL OR LTRIM(RTRIM(image_urls)) = N'');
GO
