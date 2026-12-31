import { fetch } from "expo/fetch";
import { accessToken, dropToken } from "./google";

const API = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
type Init = { method?: string; headers?: Record<string, string>; body?: string | Uint8Array<ArrayBuffer> };
export type DriveFile = { id: string; name: string };

async function call(url: string, init: Init = {}) {
  const send = (token: string) => fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  let token = await accessToken();
  let res = await send(token);
  if (res.status === 401) {
    await dropToken(token);
    token = await accessToken();
    res = await send(token);
  }
  if (!res.ok) throw new Error(`Drive error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

export async function list() {
  const files: DriveFile[] = [];
  let page = "";
  do {
    const res = await call(`${API}?spaces=appDataFolder&pageSize=1000&orderBy=modifiedTime%20desc&fields=nextPageToken,files(id,name)${page && `&pageToken=${page}`}`);
    const json = (await res.json()) as { files: DriveFile[]; nextPageToken?: string };
    files.push(...json.files);
    page = json.nextPageToken ?? "";
  } while (page);
  return files;
}

export async function create(name: string, body: string | Uint8Array<ArrayBuffer>) {
  const start = await call(`${UPLOAD}?uploadType=resumable`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, parents: ["appDataFolder"] }),
  });
  await call(start.headers.get("location")!, { method: "PUT", body });
}

export const update = (id: string, body: string) => call(`${UPLOAD}/${id}?uploadType=media`, { method: "PATCH", body });
export const download = (id: string) => call(`${API}/${id}?alt=media`);
export const remove = (id: string) => call(`${API}/${id}`, { method: "DELETE" });
