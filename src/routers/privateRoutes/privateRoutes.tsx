import React from "react";
import { Route } from "react-router-dom";
import {
  Dashboard,
  Settings,
  UpdatePassword,
  MyQrcodes,
  QrcodeGenerator,
  Subscription,
  QrcodeEdit,
  Admin,
  Company,
  Projects,
  ProjectDetail,
  Forms,
  FormEditor,
  AdminClients,
  AdminTeam,
  AdminSubscriptions,
  AdminPlans,
  AdminAudit,
} from "@/pages";
import { AppLayoutPrivate, Profilelayaout } from "@/Layout";
import { Skeleton, LazyBoundary } from "@/components";
import { AdminRoute, ProtectedRoutes, StaffRoute } from "@/guards";

// Estatísticas em chunk próprio: o recharts sai do bundle principal.
const Statistic = React.lazy(() =>
  import("@/pages/auth/statistic").then((m) => ({ default: m.Statistic })),
);

function StatisticFallback() {
  return (
    <div className="space-y-6 pt-8" aria-busy="true">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-80 w-full" />
    </div>
  );
}

function PrivateRoute() {
  return (
    <React.Fragment>
      <Route element={<ProtectedRoutes />}>
        <Route element={<AppLayoutPrivate />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route element={<Profilelayaout />}>
            <Route path="/dashboard/settings" element={<Settings />} />
            <Route
              path="/dashboard/profile/updatepassword"
              element={<UpdatePassword />}
            />
          </Route>
          <Route path="/dashboard/my-qrcodes" element={<MyQrcodes />} />
          <Route
            path="/dashboard/qrcode-generator"
            element={<QrcodeGenerator />}
          />
          <Route path="/dashboard/qrcode-edit/:id" element={<QrcodeEdit />} />
          <Route path="/dashboard/subscription" element={<Subscription />} />
          <Route path="/dashboard/company" element={<Company />} />
          <Route path="/dashboard/projects" element={<Projects />} />
          <Route path="/dashboard/projects/:id" element={<ProjectDetail />} />
          <Route path="/dashboard/forms" element={<Forms />} />
          <Route path="/dashboard/forms/:id" element={<FormEditor />} />
          <Route element={<StaffRoute />}>
            <Route path="/dashboard/admin" element={<Admin />} />
            <Route path="/dashboard/admin/clients" element={<AdminClients />} />
            <Route path="/dashboard/admin/team" element={<AdminTeam />} />
            <Route path="/dashboard/admin/subscriptions" element={<AdminSubscriptions />} />
            <Route path="/dashboard/admin/audit" element={<AdminAudit />} />
            <Route element={<AdminRoute />}>
              <Route path="/dashboard/admin/plans" element={<AdminPlans />} />
            </Route>
          </Route>
          <Route path="/dashboard/statistic" element={
              <LazyBoundary>
                <React.Suspense fallback={<StatisticFallback />}>
                  <Statistic />
                </React.Suspense>
              </LazyBoundary>
            } />
        </Route>
      </Route>
    </React.Fragment>
  );
}

export { PrivateRoute };
