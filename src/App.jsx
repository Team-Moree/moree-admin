import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Metrics from './pages/Metrics';
import Growth from './pages/Growth';
import OpsMetrics from './pages/OpsMetrics';
import FandomCategories from './pages/FandomCategories';
import FandomTargets from './pages/FandomTargets';
import StoreReports from './pages/StoreReports';
import ReviewReports from './pages/ReviewReports';
import Stores from './pages/Stores';
import Users from './pages/Users';
import Morees from './pages/Morees';
import BookmarkIcons from './pages/BookmarkIcons';
import Notifications from './pages/Notifications';
import AppNotices from './pages/AppNotices';
import Regions from './pages/Regions';
import PopupThumbnail from './pages/lab/PopupThumbnail';
import PlaygroundPreview from './pages/lab/PlaygroundPreview';
import Playground from './playground/Playground';

function PrivateRoute({ children }) {
  const location = useLocation();
  const token = sessionStorage.getItem('masterToken');
  return token ? children : <Navigate to="/login" replace state={{ from: location }} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/playground" element={<PrivateRoute><Playground /></PrivateRoute>} />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <Layout>
              <ErrorBoundary>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/growth" element={<Growth />} />
                  <Route path="/ops-metrics" element={<OpsMetrics />} />
                  <Route path="/metrics" element={<Metrics />} />
                  <Route path="/fandom-categories" element={<FandomCategories />} />
                  <Route path="/fandom-targets" element={<FandomTargets />} />
                  <Route path="/stores" element={<Stores />} />
                  <Route path="/store-reports" element={<StoreReports />} />
                  <Route path="/review-reports" element={<ReviewReports key="review" type="REVIEW" />} />
                  <Route path="/review-comment-reports" element={<ReviewReports key="comment" type="COMMENT" />} />
                  <Route path="/users" element={<Users />} />
                  <Route path="/morees" element={<Morees />} />
                  <Route path="/bookmark-icons" element={<BookmarkIcons />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/app-notices" element={<AppNotices />} />
                  <Route path="/regions" element={<Regions />} />
                  <Route path="/lab" element={<Navigate to="/lab/popup-thumbnail" replace />} />
                  <Route path="/lab/popup-thumbnail" element={<PopupThumbnail />} />
                  <Route path="/lab/playground" element={<PlaygroundPreview />} />
                </Routes>
              </ErrorBoundary>
            </Layout>
          </PrivateRoute>
        }
      />
    </Routes>
  );
}
