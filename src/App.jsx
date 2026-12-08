
import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { getDashboardPathForRole, normalizeRole } from './lib/rbac'

import Layout from './components/Layout'
import Spinner from './components/Spinner'

const Landing = lazy(() => import('./pages/Landing'))
const Explore = lazy(() => import('./pages/Explore'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ContentDashboard = lazy(() => import('./pages/ContentDashboard'))
const PathwayAdvisor = lazy(() => import('./pages/PathwayAdvisor'))
const FundingDirectory = lazy(() => import('./pages/FundingDirectory'))
const CostCalculator = lazy(() => import('./pages/CostCalculator'))
const WellnessSupport = lazy(() => import('./pages/WellnessSupport'))
const AcademicProgress = lazy(() => import('./pages/AcademicProgress'))
const Profile = lazy(() => import('./pages/Profile'))
const ApsCalculator = lazy(() => import('./pages/ApsCalculator'))
const Community = lazy(() => import('./pages/Community'))
const NetworkingEvents = lazy(() => import('./pages/NetworkingEvents'))

import AdminLayout from './components/AdminLayout'
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminCourseDetails = lazy(() => import('./pages/AdminCourseDetails'))
const AdminCatalogueTools = lazy(() => import('./pages/AdminCatalogueTools'))
const AdminVerificationQueue = lazy(() => import('./pages/AdminVerificationQueue'))
const AdminFundingManagement = lazy(() => import('./pages/AdminFundingManagement'))
const AdminReports = lazy(() => import('./pages/AdminReports'))
const AdminContentReview = lazy(() => import('./pages/AdminContentReview'))
const AdminUserManagement = lazy(() => import('./pages/AdminUserManagement'))
const ContentItems = lazy(() => import('./pages/ContentItems'))
const AdminInstitutions = lazy(() => import('./pages/AdminInstitutions'))
const AdminCourses = lazy(() => import('./pages/AdminCourses'))
const AdminBulkImport = lazy(() => import('./pages/AdminBulkImport'))
const AdminCampuses = lazy(() => import('./pages/AdminCatalogForms').then(module => ({ default: module.AdminCampuses })))
const AdminCourseForm = lazy(() => import('./pages/AdminCatalogForms').then(module => ({ default: module.AdminCourseForm })))
const AdminInstitutionForm = lazy(() => import('./pages/AdminCatalogForms').then(module => ({ default: module.AdminInstitutionForm })))

const AcademicProfile = lazy(() => import('./pages/AcademicProfile'))
const ImprovedApsCalculator = lazy(() => import('./pages/ImprovedApsCalculator'))
const CourseMatcher = lazy(() => import('./pages/CourseMatcher'))
const ApplicationTracker = lazy(() => import('./pages/ApplicationTracker'))
const SavedCourses = lazy(() => import('./pages/SavedCourses'))
const InstitutionDirectory = lazy(() => import('./pages/InstitutionDirectory'))
const InstitutionDetails = lazy(() => import('./pages/InstitutionDetails'))
const CourseCatalogue = lazy(() => import('./pages/CourseCatalogue'))
const CourseDetails = lazy(() => import('./pages/CourseDetails'))

function ProtectedRoute({ children, allowedRoles = null, fallbackPath = null }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const role = normalizeRole(profile?.role)
  const required_roles = Array.isArray(allowedRoles) ? allowedRoles.map(normalizeRole) : null

  if (required_roles && !required_roles.includes(role)) {
    return <Navigate to={fallbackPath || getDashboardPathForRole(role)} replace />
  }

  return children
}

function GuestRoute({ children }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (user) {
    return <Navigate to={getDashboardPathForRole(profile?.role)} replace />
  }

  return children
}

export default function App() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>}>
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/explore" element={<Explore />} />

      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />

      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      {/* Application pages */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['student', 'content_admin']}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/pathway" element={<PathwayAdvisor />} />
        <Route path="/applications" element={<ApplicationTracker />} />
        <Route path="/funding" element={<FundingDirectory />} />
        <Route path="/costs" element={<CostCalculator />} />
        <Route path="/wellness" element={<WellnessSupport />} />
        <Route path="/academic" element={<AcademicProgress />} />
        <Route path="/aps" element={<ApsCalculator />} />
        <Route path="/academic-profile" element={<AcademicProfile />} />
        <Route path="/aps-improved" element={<ImprovedApsCalculator />} />
        <Route path="/community" element={<Community />} />
        <Route path="/events" element={<NetworkingEvents />} />
        <Route path="/profile" element={<Profile />} />

        {/* Course catalogue pages */}
        <Route path="/institutions" element={<InstitutionDirectory />} />
        <Route path="/institutions/:id" element={<InstitutionDetails />} />
        <Route path="/courses" element={<CourseCatalogue />} />
        <Route path="/courses/:id" element={<CourseDetails />} />

        {/* Course matching page */}
        <Route path="/course-matcher" element={<CourseMatcher />} />

        {/* Application tracker and saved courses */}
        <Route path="/saved-courses" element={<SavedCourses />} />
      </Route>

      <Route
        path="/content/*"
        element={
          <ProtectedRoute allowedRoles={['content_admin']}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ContentDashboard />} />
        <Route path="items" element={<ContentItems />} />
      </Route>

      {/* Admin pages */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['admin', 'system_admin', 'staff']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="institutions" element={<ProtectedRoute allowedRoles={['admin', 'system_admin', 'staff']}><AdminInstitutions /></ProtectedRoute>} />
        <Route path="institutions/add" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminInstitutionForm /></ProtectedRoute>} />
        <Route path="institutions/:id/edit" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminInstitutionForm /></ProtectedRoute>} />
        <Route path="campuses" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCampuses /></ProtectedRoute>} />
        <Route path="courses" element={<ProtectedRoute allowedRoles={['admin', 'system_admin', 'staff']}><AdminCourses /></ProtectedRoute>} />
        <Route path="courses/add" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCourseForm /></ProtectedRoute>} />
        <Route path="courses/:id" element={<ProtectedRoute allowedRoles={['admin', 'system_admin', 'staff']}><AdminCourseDetails /></ProtectedRoute>} />
        <Route path="courses/:id/edit" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCourseForm /></ProtectedRoute>} />
        <Route path="requirements" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCatalogueTools mode="requirements" /></ProtectedRoute>} />
        <Route path="links" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCatalogueTools mode="links" /></ProtectedRoute>} />
        <Route path="intakes" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminCatalogueTools mode="intakes" /></ProtectedRoute>} />
        <Route path="verification" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminVerificationQueue /></ProtectedRoute>} />
        <Route path="content-review" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminContentReview /></ProtectedRoute>} />
        <Route path="bulk-import" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminBulkImport /></ProtectedRoute>} />
        <Route path="funding" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminFundingManagement /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute allowedRoles={['system_admin']}><AdminUserManagement /></ProtectedRoute>} />
        <Route path="roles" element={<ProtectedRoute allowedRoles={['system_admin']}><AdminUserManagement /></ProtectedRoute>} />
        <Route path="learners" element={<ProtectedRoute allowedRoles={['system_admin']}><AdminUserManagement /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute allowedRoles={['admin', 'system_admin']}><AdminReports /></ProtectedRoute>} />
        <Route path="staff" element={<ProtectedRoute allowedRoles={['system_admin']}><AdminUserManagement /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute allowedRoles={['system_admin']}><div>System settings are restricted to SysAdmin.</div></ProtectedRoute>} />
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}
