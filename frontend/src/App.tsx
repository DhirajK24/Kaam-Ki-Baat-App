import React, { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/Layout/AppShell";
import { useApp } from "./context/AppContext";
import { OnboardingPage } from "./pages/Onboarding/OnboardingPage";
import { WorkerHome } from "./pages/Worker/WorkerHome";

const DiscoverJobs = lazy(() =>
  import("./pages/Worker/DiscoverJobs").then((m) => ({ default: m.DiscoverJobs }))
);
const JobDetails = lazy(() =>
  import("./pages/Worker/JobDetails").then((m) => ({ default: m.JobDetails }))
);
const MyApplications = lazy(() =>
  import("./pages/Worker/MyApplications").then((m) => ({ default: m.MyApplications }))
);
const SavedJobs = lazy(() =>
  import("./pages/Worker/SavedJobs").then((m) => ({ default: m.SavedJobs }))
);
const ProfilePage = lazy(() =>
  import("./pages/Worker/ProfilePage").then((m) => ({ default: m.ProfilePage }))
);

const EmployerHome = lazy(() =>
  import("./pages/Employer/EmployerHome").then((m) => ({ default: m.EmployerHome }))
);
const JobPostPage = lazy(() =>
  import("./pages/Employer/JobPostPage").then((m) => ({ default: m.JobPostPage }))
);
const ManageJobs = lazy(() =>
  import("./pages/Employer/ManageJobs").then((m) => ({ default: m.ManageJobs }))
);
const ApplicantsPage = lazy(() =>
  import("./pages/Employer/ApplicantsPage").then((m) => ({ default: m.ApplicantsPage }))
);

function RouteSpinner() {
  return (
    <div className="py-12 flex justify-center">
      <div className="w-8 h-8 rounded-full border-4 border-brand-primarySoft border-t-brand-primary animate-spin" />
    </div>
  );
}

function RequireSession({ children }: { children: React.ReactNode }) {
  const { loading, profile } = useApp();
  if (loading) return <RouteSpinner />;
  if (!profile) return <Navigate to="/onboarding" replace />;
  return <AppShell>{children}</AppShell>;
}

export function App() {
  const { loading, profile } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <RouteSpinner />
      </div>
    );
  }

  return (
    <Suspense fallback={<RouteSpinner />}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />

        <Route
          path="/"
          element={
            profile ? (
              <Navigate to={profile.user.role === "employer" ? "/employer" : "/worker"} replace />
            ) : (
              <Navigate to="/onboarding" replace />
            )
          }
        />

        {/* Worker Routes */}
        <Route
          path="/worker"
          element={
            <RequireSession>
              <WorkerHome />
            </RequireSession>
          }
        />
        <Route
          path="/worker/jobs"
          element={
            <RequireSession>
              <DiscoverJobs />
            </RequireSession>
          }
        />
        <Route
          path="/worker/jobs/:id"
          element={
            <RequireSession>
              <JobDetails />
            </RequireSession>
          }
        />
        <Route
          path="/worker/applications"
          element={
            <RequireSession>
              <MyApplications />
            </RequireSession>
          }
        />
        <Route
          path="/worker/saved"
          element={
            <RequireSession>
              <SavedJobs />
            </RequireSession>
          }
        />
        <Route
          path="/worker/profile"
          element={
            <RequireSession>
              <ProfilePage />
            </RequireSession>
          }
        />

        {/* Employer Routes */}
        <Route
          path="/employer"
          element={
            <RequireSession>
              <EmployerHome />
            </RequireSession>
          }
        />
        <Route
          path="/employer/post"
          element={
            <RequireSession>
              <JobPostPage />
            </RequireSession>
          }
        />
        <Route
          path="/employer/jobs"
          element={
            <RequireSession>
              <ManageJobs />
            </RequireSession>
          }
        />
        <Route
          path="/employer/jobs/:id/edit"
          element={
            <RequireSession>
              <JobPostPage />
            </RequireSession>
          }
        />
        <Route
          path="/employer/applicants"
          element={
            <RequireSession>
              <ApplicantsPage />
            </RequireSession>
          }
        />
        <Route
          path="/employer/profile"
          element={
            <RequireSession>
              <ProfilePage />
            </RequireSession>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
