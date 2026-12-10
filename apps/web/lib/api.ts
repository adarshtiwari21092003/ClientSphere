const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined
      ? undefined
      : JSON.stringify(options.body),
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data as T;
}

export type CRMUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "SALES_REP";
};

export type CRMDeal = {
  id: string;
  title: string;
  value: number;
  stage: string;
  probability: number;
  expectedAt: string | null;
  company?: { id: string; name: string } | null;
  owner?: { id: string; name: string } | null;
};

export type CRMTask = {
  id: string;
  title: string;
  description?: string | null;
  dueDate: string | null;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED";
};

export type CRMCompany = {
  id: string;
  name: string;
  industry?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type CRMContact = {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  companyId?: string | null;
  company?: { id: string; name: string } | null;
};

export type DashboardData = {
  stats: {
    companies: number;
    contacts: number;
    activeDeals: number;
    activePipelineValue: number;
    wonDeals: number;
    wonRevenue: number;
    pendingTasks: number;
  };
  recentDeals: CRMDeal[];
  upcomingTasks: CRMTask[];
  pipeline: {
    stage: string;
    _count: { id: number };
    _sum: { value: number | null };
  }[];
};
