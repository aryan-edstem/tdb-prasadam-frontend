import { useEffect, useRef } from "react";
import {
  NavLink,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from "react-router";
import CartPage from "./pages/CartPage";
import ItemsPage from "./pages/ItemsPage";
import OrdersPage from "./pages/OrdersPage";

export default function App() {
  const [searchParams] = useSearchParams();
  const templeId = searchParams.get("temple");
  const search = templeId
    ? `?${new URLSearchParams({ temple: templeId })}`
    : "";
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className="min-h-screen wrap-anywhere bg-surface text-stone-900">
      <header className="border-b-4 border-accent bg-brand text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <p className="text-xl font-bold tracking-tight">Prasadam Pre-order</p>
          <nav aria-label="Main" className="flex flex-wrap gap-2">
            <NavLink
              to={{ pathname: "/", search }}
              className="flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=page]:bg-brand-dark aria-[current=page]:text-accent"
            >
              Items
            </NavLink>
            <NavLink
              to={{ pathname: "/cart", search }}
              className="flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=page]:bg-brand-dark aria-[current=page]:text-accent"
            >
              Cart
            </NavLink>
            <NavLink
              to={{ pathname: "/orders", search }}
              className="flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=page]:bg-brand-dark aria-[current=page]:text-accent"
            >
              Orders
            </NavLink>
          </nav>
        </div>
      </header>
      <main
        ref={mainRef}
        tabIndex={-1}
        aria-labelledby="page-title"
        className="mx-auto max-w-5xl px-4 py-6 outline-none sm:py-8"
      >
        <Routes>
          <Route path="/" element={<ItemsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
        </Routes>
      </main>
    </div>
  );
}
