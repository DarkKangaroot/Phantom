import axios from "axios";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/utils/jwtToken.utils";
import showSessionExpiredModal from "@/utils/showSessionExpiredModal";
import { notifications } from "@mantine/notifications";

type RequestErrorDetails = {
  title: string;
  message: string;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const useRequest = axios.create({
  baseURL: apiBaseUrl || "/",
});

useRequest.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (refreshToken) {
    config.headers.set("AccessToken", refreshToken);
  }

  return config;
});

useRequest.interceptors.response.use(
  (response) => {
    if (typeof response.data === "string" && response.data.trim()) {
      notifications.show({
        title: "Success",
        position: "top-right",
        message: response.data,
        color: "green",
      });
    }

    return response;
  },
  handleRequestError,
);

async function handleRequestError(error: unknown): Promise<never> {
  if (axios.isCancel(error)) {
    throw error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      showSessionExpiredModal();
      throw error;
    }

    const details = await getErrorDetails(error.response?.data);
    notifications.show({
      title: details.title,
      position: "top-right",
      message: details.message || error.message || "The request failed.",
      color: "red",
    });
    throw error;
  }

  notifications.show({
    title: "Request failed",
    position: "top-right",
    message: error instanceof Error ? error.message : "An unexpected error occurred.",
    color: "red",
  });
  throw error;
}

async function getErrorDetails(data: unknown): Promise<RequestErrorDetails> {
  let responseData = data;

  if (responseData instanceof Blob) {
    const text = await responseData.text();
    try {
      responseData = JSON.parse(text) as unknown;
    } catch {
      return { title: "Request failed", message: text };
    }
  }

  if (typeof responseData === "string") {
    const text = responseData;
    try {
      responseData = JSON.parse(text) as unknown;
    } catch {
      return { title: "Request failed", message: text };
    }
  }

  if (responseData && typeof responseData === "object") {
    const body = responseData as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title : "Request failed";
    const validationErrors = body.errors && typeof body.errors === "object"
      ? Object.values(body.errors as Record<string, unknown>)
        .flatMap((value) =>
          Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [],
        )
        .join(" ")
      : "";
    const message = typeof body.error === "string"
      ? body.error
      : typeof body.detail === "string"
        ? body.detail
        : validationErrors || title;

    return { title, message };
  }

  return {
    title: "Request failed",
    message: typeof responseData === "string" ? responseData : "",
  };
}

export default useRequest;
