import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: `${BASE}/api`,
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function saveToken(token: string) {
  await AsyncStorage.setItem("auth_token", token);
}

export async function clearToken() {
  await AsyncStorage.removeItem("auth_token");
}

export async function getToken() {
  return await AsyncStorage.getItem("auth_token");
}

export function formatError(e: any): string {
  const d = e?.response?.data?.detail;
  if (!d) return e?.message || "Erreur inconnue";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x: any) => x?.msg || JSON.stringify(x)).join(", ");
  return JSON.stringify(d);
}
