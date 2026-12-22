import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { getItems, getTemples } from "../api/mockApi";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";

const fieldClassName =
  "mt-1.5 block min-h-11 w-full rounded-lg border border-control bg-white px-3 font-normal shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const statusClassName =
  "not-empty:rounded-xl not-empty:border not-empty:border-dashed not-empty:border-line not-empty:bg-white not-empty:px-4 not-empty:py-8 text-center text-stone-700";

export default function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const temples = useQuery({ queryKey: ["temples"], queryFn: getTemples });
  const selectedTemple =
    temples.data?.find(({ id }) => id === searchParams.get("temple")) ??
    temples.data?.at(0);

  return (
    <div className="space-y-6">
      <title>Prasadam items | Prasadam Pre-order</title>
      <h1
        id="page-title"
        className="text-3xl font-bold tracking-tight text-brand"
      >
        Prasadam items
      </h1>
      {temples.isPending && (
        <p role="status" className={statusClassName}>
          Loading temples…
        </p>
      )}
      {temples.isLoadingError && (
        <ErrorMessage
          message="We could not load the temples."
          onRetry={() => void temples.refetch()}
        />
      )}
      {temples.data && !selectedTemple && (
        <p role="status" className={statusClassName}>
          No temples are available.
        </p>
      )}
      {selectedTemple && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-medium">
            Temple
            <select
              name="temple"
              value={selectedTemple.id}
              onChange={(event) =>
                setSearchParams({ temple: event.target.value })
              }
              className={fieldClassName}
            >
              {temples.data?.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <TempleItems key={selectedTemple.id} templeId={selectedTemple.id} />
        </div>
      )}
    </div>
  );
}

function TempleItems({ templeId }: { templeId: string }) {
  const [search, setSearch] = useState("");
  const items = useQuery({
    queryKey: ["items", templeId],
    queryFn: () => getItems(templeId),
  });

  const searchText = search.trim().toLowerCase();
  const activeItems = items.data?.filter(({ active }) => active) ?? [];
  const matchingItems = activeItems.filter(({ name }) =>
    name.toLowerCase().includes(searchText),
  );

  function getStatus(): string {
    if (items.isPending) return "Loading items…";
    if (items.isLoadingError) return "";
    if (activeItems.length === 0) return "This temple has no items right now.";
    if (matchingItems.length === 0) return `No items match "${search.trim()}".`;
    return `Showing ${matchingItems.length} of ${activeItems.length} ${activeItems.length === 1 ? "item" : "items"}`;
  }

  return (
    <>
      <label className="block font-medium">
        Search items
        <input
          type="search"
          name="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={fieldClassName}
        />
      </label>
      <p
        role="status"
        className={`${matchingItems.length > 0 ? "text-stone-700" : statusClassName} sm:col-span-2`}
      >
        {getStatus()}
      </p>
      {items.isLoadingError && (
        <div className="sm:col-span-2">
          <ErrorMessage
            message="We could not load the items."
            onRetry={() => void items.refetch()}
          />
        </div>
      )}
      {matchingItems.length > 0 && (
        <ul className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
          {matchingItems.map((item) => (
            <li key={item.id}>
              <ItemCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
