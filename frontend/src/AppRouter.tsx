import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link
} from "react-router-dom";

import App from "./App";
import AutoResearch from "./components/AutoResearch";
import Navbar from "./components/Navbar";
import SearchBar from "./components/SearchBar";
import SavedSources from "./components/SavedSources";
import BackendStatus from "./components/BackendStatus";

function NotFound() {
  return (
    <main className="route-not-found">
      <h1>404</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/" className="route-home-link">
        Return Home
      </Link>
    </main>
  );
}

function AppRouter() {
  return (
    <BrowserRouter>

      <Navbar />

      <Routes>

        <Route path="/" element={<AutoResearch />} />

        <Route path="/evidence" element={<App />} />

        <Route
          path="/search"
          element={<SearchBar />}
        />

        <Route
          path="/saved-sources"
          element={<SavedSources />}
        />

        <Route
          path="/backend-status"
          element={<BackendStatus />}
        />

        <Route
          path="/search.html"
          element={<Navigate to="/search" replace />}
        />

        <Route
          path="/saved-sources.html"
          element={<Navigate to="/saved-sources" replace />}
        />

        <Route
          path="/backend-status.html"
          element={<Navigate to="/backend-status" replace />}
        />

        <Route path="*" element={<NotFound />} />

      </Routes>

    </BrowserRouter>
  );
}

export default AppRouter;
