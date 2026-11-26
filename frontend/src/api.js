import axios from "axios";
import { mockHealth, mockEncode, mockSimulate, mockDecode, mockResults } from "./mock";

export const USE_MOCK = false;

const http = axios.create({ baseURL: "/api" });

export async function health() {
  if (USE_MOCK) return mockHealth();
  const { data } = await http.get("/health");
  return data;
}

export async function encode(file, redundancy = 0.1) {
  if (USE_MOCK) return mockEncode(file, redundancy);
  const form = new FormData();
  form.append("file", file);
  form.append("redundancy", String(redundancy));
  const { data } = await http.post("/encode", form);
  return data;
}

export async function simulate(params) {
  if (USE_MOCK) return mockSimulate(params);
  const { data } = await http.post("/simulate", params);
  return data;
}

export async function decode(params) {
  if (USE_MOCK) return mockDecode(params);
  const { data } = await http.post("/decode", { job_id: params.job_id });
  return data;
}

export async function results() {
  if (USE_MOCK) return mockResults;
  const { data } = await http.get("/results");
  return data;
}

export async function downloadRecovered(url, originalFile) {
  if (USE_MOCK) return originalFile;
  const { data } = await axios.get(url, { responseType: "blob" });
  return data;
}

export function errorMessage(err) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (!err?.response || err.response.status >= 500) {
    return "Can't reach the backend. Check that it is running on port 8000.";
  }
  return err?.message ?? "Unknown error";
}
