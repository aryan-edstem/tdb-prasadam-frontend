import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { getItems, getTemples } from "../api/mockApi";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";

const fieldClassName =
  "mt-1 block min-h-11 w-full rounded-md border border-stone-500 bg-white px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800";

export default function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const temples = useQuery({ queryKey: ["temples"], queryFn: getTemples });
  const selectedTemple =
    temples.data?.find(({ id }) => id === searchParams.get("temple")) ??
    temples.data?.at(0);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Prasadam items</h1>
      {temples.isPending && <p role="status">Loading temples…</p>}
      {temples.isLoadingError && (
        <ErrorMessage
          message="We could not load the temples."
          onRetry={() => void temples.refetch()}
        />
      )}
      {temples.data && !selectedTemple && (
        <p role="status">No temples are available.</p>
      )}
      {selectedTemple && (
        <>
          <label className="block max-w-md font-medium">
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
        </>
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
    return "";
  }

  return (
    <>
      <label className="block max-w-md font-medium">
        Search items
        <input
          type="search"
          name="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={fieldClassName}
        />
      </label>
      <p role="status" className="text-stone-700">
        {getStatus()}
      </p>
      {items.isLoadingError && (
        <ErrorMessage
          message="We could not load the items."
          onRetry={() => void items.refetch()}
        />
      )}
      {matchingItems.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
