import "./App.css";
import AppRoutes from "./routes/AppRoutes";
import { Toaster } from "react-hot-toast";
import ErrorBoundary from "./components/common/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary>
      <Toaster position="top-right" />
      <AppRoutes />
    </ErrorBoundary>
  );
}

export default App;
