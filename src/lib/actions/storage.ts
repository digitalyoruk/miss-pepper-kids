"use server";

import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "media";

function getExtension(filename: string): string {
  const m = filename.match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toLowerCase() : "jpg";
}

/**
 * Upload a file to the media bucket and return its public URL.
 * Uses admin client; call only from server (e.g. server actions).
 */
export async function uploadToMediaBucket(
  file: File,
  pathPrefix: string
): Promise<{ url: string } | { error: string }> {
  const supabase = createAdminClient();
  const ext = getExtension(file.name);
  const path = `${pathPrefix}/${crypto.randomUUID()}.${ext}`;

  const { data, error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });

  if (error) {
    return { error: error.message };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(data.path);
  return { url: publicUrl };
}
