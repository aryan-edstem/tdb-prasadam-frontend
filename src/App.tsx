import { NavLink, Route, Routes } from "react-router";

export default function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 p-4">
          <p className="text-xl font-bold">Prasadam Pre-order</p>
          <nav aria-label="Main" className="flex gap-4">
            <NavLink to="/" className="underline-offset-4 hover:underline">
              Home
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        <Routes>
          <Route
            path="/"
            element={<h1 className="text-2xl font-bold">Welcome</h1>}
          />
        </Routes>
      </main>
    </div>
  );
}
