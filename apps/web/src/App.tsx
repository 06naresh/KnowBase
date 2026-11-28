import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AdminLayout } from "@/layouts/AdminLayout";
import { AgentLayout } from "@/layouts/AgentLayout";
import { CustomerLayout } from "@/layouts/CustomerLayout";
import { PublicLayout } from "@/layouts/PublicLayout";
import { ArticlePage } from "@/pages/ArticlePage";
import { AdminAuditLogsPage } from "@/pages/admin/AdminAuditLogsPage";
import { AdminCategoriesPage } from "@/pages/admin/AdminCategoriesPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminFaqsPage } from "@/pages/admin/AdminFaqsPage";
import { AdminKnowledgePage } from "@/pages/admin/AdminKnowledgePage";
import { AdminRolesPage } from "@/pages/admin/AdminRolesPage";
import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";
import { AdminTicketsPage } from "@/pages/admin/AdminTicketsPage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { AgentDashboardPage } from "@/pages/agent/AgentDashboardPage";
import { AgentNotificationsPage } from "@/pages/agent/AgentNotificationsPage";
import { AgentTicketListPage } from "@/pages/agent/AgentTicketListPage";
import { AgentTicketWorkspacePage } from "@/pages/agent/AgentTicketWorkspacePage";
import { CustomerDashboardPage } from "@/pages/customer/CustomerDashboardPage";
import { FaqPage } from "@/pages/FaqPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { HomePage } from "@/pages/HomePage";
import { KnowledgePage } from "@/pages/KnowledgePage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { NotificationsPage } from "@/pages/customer/NotificationsPage";
import { ProfilePage } from "@/pages/customer/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { TicketCreatePage } from "@/pages/customer/TicketCreatePage";
import { TicketDetailPage } from "@/pages/customer/TicketDetailPage";
import { TicketListPage } from "@/pages/customer/TicketListPage";
import { RequireAdmin } from "@/routes/require-admin";
import { RequireAgent } from "@/routes/require-agent";
import { RequireCustomer } from "@/routes/require-customer";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="knowledge" element={<KnowledgePage />} />
          <Route path="knowledge/:slug" element={<ArticlePage />} />
          <Route path="faqs" element={<FaqPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/customer" element={<RequireCustomer />}>
          <Route element={<CustomerLayout />}>
            <Route path="dashboard" element={<CustomerDashboardPage />} />
            <Route path="tickets" element={<TicketListPage />} />
            <Route path="tickets/new" element={<TicketCreatePage />} />
            <Route path="tickets/:ticketId" element={<TicketDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        <Route path="/agent" element={<RequireAgent />}>
          <Route element={<AgentLayout />}>
            <Route path="dashboard" element={<AgentDashboardPage />} />
            <Route path="tickets" element={<AgentTicketListPage />} />
            <Route path="tickets/:ticketId" element={<AgentTicketWorkspacePage />} />
            <Route path="notifications" element={<AgentNotificationsPage />} />
          </Route>
        </Route>

        <Route path="/admin" element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="roles" element={<AdminRolesPage />} />
            <Route path="tickets" element={<AdminTicketsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="knowledge" element={<AdminKnowledgePage />} />
            <Route path="faqs" element={<AdminFaqsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
