import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { fetchMe, getToken } from "./api";
import { hrefFor } from "./utils/links";
import { SiteHeader } from "./components/Head";
import { Footer } from "./components/Footer";
import { OnboardingTour } from "./components/Navigator";

// Сторінки вантажаться окремими чанками: великий бандл (500+ КБ) не блокує
// відкриття першого екрана. React.lazy чекає завершення завантаження —
// поки чанк летить, показується PageLoading.
const HomePage = lazy(() => import("./pages/Home").then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import("./pages/About").then((m) => ({ default: m.AboutPage })));
const DepartmentsPage = lazy(() =>
  import("./pages/Departments").then((m) => ({ default: m.DepartmentsPage })),
);
const DocumentationPage = lazy(() =>
  import("./pages/Documentation").then((m) => ({ default: m.DocumentationPage })),
);
const PatientsPage = lazy(() =>
  import("./pages/ForPatients").then((m) => ({ default: m.PatientsPage })),
);
const ContactsPage = lazy(() =>
  import("./pages/Links").then((m) => ({ default: m.ContactsPage })),
);
const ApplicationsPage = lazy(() =>
  import("./pages/Applications").then((m) => ({ default: m.ApplicationsPage })),
);
const ReviewsPage = lazy(() =>
  import("./pages/Reviews").then((m) => ({ default: m.ReviewsPage })),
);
const CabinetPage = lazy(() =>
  import("./pages/Cabinet").then((m) => ({ default: m.CabinetPage })),
);
const PanelPage = lazy(() =>
  import("./pages/MedPanel").then((m) => ({ default: m.PanelPage })),
);
const AnnouncementsPage = lazy(() =>
  import("./pages/AnnouncementsPage").then((m) => ({ default: m.AnnouncementsPage })),
);
const AnnouncementPage = lazy(() =>
  import("./pages/Announcements").then((m) => ({ default: m.AnnouncementPage })),
);
const ChangelogPage = lazy(() =>
  import("./pages/Changelog").then((m) => ({ default: m.ChangelogPage })),
);
const LegalPage = lazy(() => import("./pages/Legal").then((m) => ({ default: m.LegalPage })));

function PageLoading() {
  return (
    <p
      style={{
        padding: "48px 16px",
        textAlign: "center",
        color: "#0e3a53",
        fontSize: 15,
      }}
    >
      Завантаження...
    </p>
  );
}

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
        <Suspense fallback={<PageLoading />}>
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
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default App;
