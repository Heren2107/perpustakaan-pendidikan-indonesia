export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Server perpustakaan tidak dapat dihubungi. Pastikan server berjalan.");
  }

  if (response.status >= 500) {
    throw new Error(`Server perpustakaan mengalami kendala (HTTP ${response.status}).`);
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Server mengirim respons yang tidak valid.");
  }
  if (!response.ok) throw new Error(result.error || "Permintaan tidak berhasil.");
  return result;
}
