/** Sends a file from the browser straight to Cloudinary with fields signed on the server. Resolves to its public id. */
export function sendFile({ url, fields }: { url: string; fields: Record<string, string> }, file: Blob, name: string, onProgress?: (percent: number) => void) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  body.append("file", file, name);
  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    request.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
    request.onload = () => {
      let reply: { public_id?: string; error?: { message?: string } } = {};
      try {
        reply = JSON.parse(request.responseText || "{}");
      } catch { /* not JSON: handled as a refusal below */ }
      if (request.status < 300 && reply.public_id) resolve(reply.public_id);
      else reject(new Error(reply.error?.message ?? "Cloudinary did not accept this file."));
    };
    request.send(body);
  });
}
