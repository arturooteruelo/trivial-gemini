-- Run this in your Supabase SQL Editor to allow image uploads

-- 1. Give authenticated users permission to upload (INSERT) files to the 'avatars' bucket
CREATE POLICY "Allow authenticated uploads" 
ON storage.objects 
FOR INSERT 
TO authenticated 
WITH CHECK ( bucket_id = 'avatars' );

-- 2. Give authenticated users permission to update/replace existing files
CREATE POLICY "Allow authenticated updates" 
ON storage.objects 
FOR UPDATE 
TO authenticated 
USING ( bucket_id = 'avatars' );

-- 3. Give authenticated users permission to delete files (optional, but good for cleanup)
CREATE POLICY "Allow authenticated deletes" 
ON storage.objects 
FOR DELETE 
TO authenticated 
USING ( bucket_id = 'avatars' );
