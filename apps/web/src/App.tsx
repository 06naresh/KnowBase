import { BrowserRouter, Route, Routes } from "react-router-dom";

import { CustomerLayout } from "@/layouts/CustomerLayout";
import { PublicLayout } from "@/layouts/PublicLayout";
import { ArticlePage } from "@/pages/ArticlePage";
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
      </Routes>
    </BrowserRouter>
  );
}
