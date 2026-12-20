import { useEffect } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { fetchMe, getToken } from "./api";
import { hrefFor } from "./utils/links";
import { SiteHeader } from "./components/Head";
import { Footer } from "./components/Footer";
import { OnboardingTour } from "./components/Navigator";
import { HomePage } from "./pages/Home";
import { AboutPage } from "./pages/About";
import { DepartmentsPage } from "./pages/Departments";
import { DocumentationPage } from "./pages/Documentation";
import { PatientsPage } from "./pages/ForPatients";
import { ContactsPage } from "./pages/Links";
import { ApplicationsPage } from "./pages/Applications";
import { ReviewsPage } from "./pages/Reviews";
import { CabinetPage } from "./pages/Cabinet";
import { PanelPage } from "./pages/MedPanel";
import { AnnouncementsPage } from "./pages/AnnouncementsPage";
import { AnnouncementPage } from "./pages/Announcements";
import { ChangelogPage } from "./pages/Changelog";
import { LegalPage } from "./pages/Legal";

function ProfileGuard() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!getToken()) return;
    void fetchMe().then((me) => {
      if (!me?.needsProfile) return;
      if (window.location.pathname.startsWith(hrefFor("/cabinet"))) return;
      window.location.assign(hrefFor("/cabinet/profile"));
    });
  }, [pathname]);

  return null;
}

function App() {
  return (
    <>
      <ProfileGuard />
      <OnboardingTour />
      <SiteHeader />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/departments/:deptId" element={<DepartmentsPage />} />
          <Route path="/documentation" element={<DocumentationPage />} />
          <Route path="/for-patients" element={<PatientsPage />} />
          <Route path="/forms" element={<ApplicationsPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/cabinet" element={<CabinetPage />} />
          <Route path="/cabinet/*" element={<CabinetPage />} />
          <Route path="/medpanel" element={<PanelPage />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/announcements/:annId" element={<AnnouncementPage />} />
          <Route path="/changelog" element={<ChangelogPage />} />
          <Route path="/links" element={<ContactsPage />} />
          <Route path="/terms" element={<LegalPage section="terms" />} />
          <Route path="/privacy" element={<LegalPage section="privacy" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export default App;
