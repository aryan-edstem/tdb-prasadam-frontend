import { NavLink, Route, Routes } from "react-router";
import ItemsPage from "./pages/ItemsPage";

export default function App() {
  return (
    <div className="min-h-screen bg-surface text-stone-900">
      <header className="border-b-4 border-accent bg-brand text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <p className="text-xl font-bold tracking-tight">Prasadam Pre-order</p>
          <nav aria-label="Main" className="flex flex-wrap gap-2">
            <NavLink
              to="/"
              className="flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=page]:bg-brand-dark aria-[current=page]:text-accent"
            >
              Items
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <Routes>
          <Route path="/" element={<ItemsPage />} />
        </Routes>
      </main>
    </div>
  );
}
