import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "../App";
import { VoiceCapturePanel } from "../components/Voice/VoiceCapturePanel";
import { AppProvider } from "../context/AppContext";
import { ToastProvider } from "../context/ToastContext";
import { JobPostPage } from "../pages/Employer/JobPostPage";
import { DiscoverJobs } from "../pages/Worker/DiscoverJobs";
import "../i18n";

function renderWithProviders(ui: React.ReactElement, initialRoute = "/onboarding") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <ToastProvider>
          <AppProvider>{ui}</AppProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const BASE_CONFIG = {
  app_name: "KaamKiBaat",
  app_env: "demo",
  ai_provider: "local",
  languages: [
    { code: "hi-IN", label: "हिन्दी", english_label: "Hindi" },
    { code: "mr-IN", label: "मराठी", english_label: "Marathi" },
    { code: "en-IN", label: "English", english_label: "English" },
  ],
  categories: [
    { id: "construction", label: "Construction Worker" },
    { id: "electrician", label: "Electrician" },
  ],
  cities: [
    { name: "Pune", latitude: 18.52, longitude: 73.85 },
    { name: "Shirpur", latitude: 21.34, longitude: 74.88 },
  ],
  demo_personas: [],
};

describe("KaamKiBaat Frontend", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders onboarding welcome, language selection, and role selection", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/config")) {
        return new Response(JSON.stringify(BASE_CONFIG), { status: 200 });
      }
      if (url.endsWith("/auth/session")) {
        return new Response(JSON.stringify({ authenticated: false, profile: null }), { status: 200 });
      }
      if (url.endsWith("/auth/demo-session") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            authenticated: true,
            profile: {
              user: {
                id: 1,
                role: "worker",
                name: "Demo Worker",
                preferred_language: "en-IN",
                city: "Pune",
                is_demo: true,
              },
              worker_profile: { skills: "", experience_years: 0, wage_frequency: "daily" },
              employer_profile: null,
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/dashboard/worker")) {
        return new Response(
          JSON.stringify({
            stats: { open_jobs_total: 1, applications_count: 0, accepted_count: 0, saved_count: 0 },
            recommended_jobs: [
              {
                id: 10,
                employer_id: 1,
                employer_name: "Sahyadri Builders",
                employer_business_type: "Contractor",
                title: "Construction Helper",
                category: "construction",
                description: "Daily site work",
                city: "Pune",
                wage_amount: 800,
                wage_frequency: "daily",
                employment_type: "daily",
                vacancies: 3,
                skills_required: "helper",
                status: "open",
                is_demo: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                match_score: 92,
                match_reasons: ["selected_city"],
                factor_scores: {},
                is_saved: false,
                has_applied: false,
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    vi.stubGlobal("fetch", mockFetch);

    renderWithProviders(<App />);

    // Step 1 Welcome
    const startBtn = await screen.findByRole("button", { name: /शुरू करें|Get Started|सुरू करा/i });
    fireEvent.click(startBtn);

    // Step 2 Select English
    const enRadio = await screen.findByRole("radio", { name: /English/i });
    fireEvent.click(enRadio);
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Step 3 Select Worker role
    const workerBtn = await screen.findByRole("button", { name: /Speak to find nearby jobs/i });
    fireEvent.click(workerBtn);

    // Lands on WorkerHome and renders DB job card
    expect(await screen.findByText("Construction Helper")).toBeInTheDocument();
    expect(screen.getByText(/₹800\/day/)).toBeInTheDocument();
  });

  it("handles unsupported voice recognition gracefully with manual text fallback", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ authenticated: false, profile: null }), { status: 200 }))
    );
    const onSubmit = vi.fn();

    renderWithProviders(
      <VoiceCapturePanel
        actionLabel="Search"
        placeholder="Type work..."
        onSubmitText={onSubmit}
      />
    );

    const micBtn = await screen.findByRole("button", { name: /Tap to speak|बोलने के लिए दबाएं|बोलण्यासाठी दाबा/i });
    fireEvent.click(micBtn);

    await waitFor(() => {
      expect(screen.getByText(/not supported|उपलब्ध नहीं|उपलब्ध नाही/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText("Type work...");
    fireEvent.change(input, { target: { value: "Pune electrician" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onSubmit).toHaveBeenCalledWith("Pune electrician");
  });

  it("renders job posting form and submits new job", async () => {
    localStorage.setItem("kaamkibaat_language", "en-IN");
    const postSpy = vi.fn();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/config")) return new Response(JSON.stringify(BASE_CONFIG), { status: 200 });
        if (url.endsWith("/auth/session")) {
          return new Response(
            JSON.stringify({
              authenticated: true,
              profile: {
                user: { id: 2, role: "employer", name: "Suresh", preferred_language: "en-IN", city: "Pune", is_demo: true },
                employer_profile: { business_name: "Suresh Infra", business_type: "Contractor", city: "Pune" },
              },
            }),
            { status: 200 }
          );
        }
        if (url.endsWith("/jobs") && init?.method === "POST") {
          postSpy(JSON.parse(String(init.body)));
          return new Response(JSON.stringify({ id: 99, title: "Wireman" }), { status: 201 });
        }
        return new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 });
      })
    );

    renderWithProviders(<JobPostPage />, "/employer/post?mode=manual");

    const titleInput = await screen.findByLabelText(/Job Title/i);
    fireEvent.change(titleInput, { target: { value: "Wireman" } });
    fireEvent.change(screen.getByLabelText(/Wage Amount/i), { target: { value: "900" } });
    fireEvent.change(screen.getByLabelText(/Job Description/i), { target: { value: "Shop wiring job" } });
    fireEvent.click(screen.getByRole("button", { name: /Publish Job/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Wireman", wage_amount: 900 })
      );
    });
  });

  it("displays API error state gracefully when job loading fails", async () => {
    localStorage.setItem("kaamkibaat_language", "en-IN");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/config")) return new Response(JSON.stringify(BASE_CONFIG), { status: 200 });
        if (url.endsWith("/auth/session")) {
          return new Response(JSON.stringify({ authenticated: false, profile: null }), { status: 200 });
        }
        if (url.includes("/jobs")) {
          return new Response(JSON.stringify({ detail: "Database temporarily busy" }), { status: 500 });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      })
    );

    renderWithProviders(<DiscoverJobs />, "/worker/jobs");
    expect(await screen.findByRole("alert")).toHaveTextContent("Database temporarily busy");
  });
});
