import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/index";
import { supabaseConfigured } from "./lib/supabase";

/** Shown until .env.local points at a Supabase project. */
const SetupNeeded = () => (
  <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
    <div className="max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900">Connect Supabase</h1>
      <p className="mt-2 text-sm text-gray-600">
        Create <code className="rounded bg-gray-100 px-1">.env.local</code> next to{" "}
        <code className="rounded bg-gray-100 px-1">package.json</code> with your project's values
        (Supabase dashboard › Project Settings › API), then restart <code>npm run dev</code>:
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-900 p-4 text-xs text-gray-100">
{`VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key`}
      </pre>
      <p className="mt-4 text-sm text-gray-600">
        The database schema lives in the server repository under <code>supabase/migrations</code>. See its README.
      </p>
    </div>
  </div>
);

const App = () =>
  supabaseConfigured ? (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  ) : (
    <SetupNeeded />
  );

export default App;
