import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProfileHud from './components/ProfileHud/ProfileHud';
import GradingNotifier from './components/GradingNotifier/GradingNotifier';
import TetLayer, { TetAttemptBackdrop } from './components/TetLayer/TetLayer';
import ServerWakeBanner from './components/ServerWakeBanner/ServerWakeBanner';
import MusicPlayer from './components/MusicPlayer/MusicPlayer';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SkillTestsPage from './pages/SkillTestsPage';
import WritingAttemptPage from './pages/WritingAttemptPage';
import ReadingAttemptPage from './pages/ReadingAttemptPage';
import ListeningAttemptPage from './pages/ListeningAttemptPage';
import ExamPage from './pages/ExamPage';
import SpeakingAttemptPage from './pages/SpeakingAttemptPage';
import SpeakingComposerPage from './pages/SpeakingComposerPage';
import SubmissionsPage from './pages/SubmissionsPage';
import SubmissionDetailPage from './pages/SubmissionDetailPage';
import CreateTestPage from './pages/CreateTestPage';
import ShopPage from './pages/ShopPage';
import LeaderboardPage from './pages/LeaderboardPage';
import { isAdmin } from './lib/auth';

// `focus` hides the ProfileHud and the falling petals — used on attempt
// pages and the review of a submission, where the test takes the whole
// screen and the candidate navigates away on their own. Those get the Tết
// theme as a still backdrop, except the exam view (`plain`), which stays
// the way the real computer-delivered test looks.
function PrivateRoute({ children, focus = false, plain = false }) {
  const token = localStorage.getItem('access_token');
  if (!token) return <Navigate to="/login" replace />;
  return (
    <>
      {!focus && <ProfileHud />}
      {!focus && <TetLayer />}
      {focus && !plain && <TetAttemptBackdrop />}
      {children}
    </>
  );
}

// Gates a route to admin accounts — the button that links here is already
// hidden for non-admins (DashboardPage), this is the defense-in-depth layer
// for anyone who navigates to the URL directly. The backend
// (middleware.RequireAdmin) is the real enforcement point either way.
function AdminRoute({ children }) {
  const token = localStorage.getItem('access_token');
  if (!token) return <Navigate to="/login" replace />;
  if (!isAdmin()) return <Navigate to="/dashboard" replace />;
  return (
    <>
      <ProfileHud />
      <TetLayer />
      {children}
    </>
  );
}

const signedIn = () => !!localStorage.getItem('access_token');

// The site's own address (and any unknown path) opens the dashboard for
// someone already signed in, the login page otherwise. An expired access
// token is fine here: the dashboard's first request refreshes it, and only
// a refresh token that is gone or expired sends the user to /login.
function HomeRedirect() {
  return <Navigate to={signedIn() ? '/dashboard' : '/login'} replace />;
}

// Login and register are for signed-out visitors; a signed-in one goes on
// to the dashboard instead of being asked for a password again.
function SignedOutRoute({ children }) {
  if (signedIn()) return <Navigate to="/dashboard" replace />;
  return (
    <>
      <TetLayer />
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<SignedOutRoute><LoginPage /></SignedOutRoute>} />
        <Route path="/register" element={<SignedOutRoute><RegisterPage /></SignedOutRoute>} />
        <Route path="/dashboard" element={
          <PrivateRoute>
            <DashboardPage />
          </PrivateRoute>
        } />
        <Route path="/practice/:skill" element={
          <PrivateRoute>
            <SkillTestsPage />
          </PrivateRoute>
        } />
        <Route path="/practice/writing/:testId" element={
          <PrivateRoute focus>
            <WritingAttemptPage />
          </PrivateRoute>
        } />
        <Route path="/practice/reading/:testId" element={
          <PrivateRoute focus>
            <ReadingAttemptPage />
          </PrivateRoute>
        } />
        <Route path="/practice/listening/:testId" element={
          <PrivateRoute focus>
            <ListeningAttemptPage />
          </PrivateRoute>
        } />
        <Route path="/exam/:skill/:testId" element={
          <PrivateRoute focus plain>
            <ExamPage />
          </PrivateRoute>
        } />
        <Route path="/practice/speaking/custom/new" element={
          <PrivateRoute>
            <SpeakingComposerPage />
          </PrivateRoute>
        } />
        <Route path="/practice/speaking/custom/:testId/edit" element={
          <PrivateRoute>
            <SpeakingComposerPage />
          </PrivateRoute>
        } />
        <Route path="/practice/speaking/:testId" element={
          <PrivateRoute focus>
            <SpeakingAttemptPage />
          </PrivateRoute>
        } />
        <Route path="/leaderboard" element={
          <PrivateRoute>
            <LeaderboardPage />
          </PrivateRoute>
        } />
        <Route path="/shop" element={
          <PrivateRoute>
            <ShopPage />
          </PrivateRoute>
        } />
        <Route path="/submissions" element={
          <PrivateRoute>
            <SubmissionsPage />
          </PrivateRoute>
        } />
        <Route path="/submissions/:submissionId" element={
          <PrivateRoute focus>
            <SubmissionDetailPage />
          </PrivateRoute>
        } />
        <Route path="/tests/create" element={
          <AdminRoute>
            <CreateTestPage />
          </AdminRoute>
        } />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
      <GradingNotifier />
      <ServerWakeBanner />
      <MusicPlayer />
    </BrowserRouter>
  );
}
