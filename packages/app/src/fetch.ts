import {
  focusManager,
  hashKey,
  type InfiniteData,
  type Query,
  type QueryClient,
  type QueryKey,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/solid-query";
import { type Accessor, createMemo, flush, isPending } from "solid-js";

export const LIVE_RELOAD_MS = 5_000;

export interface FetchState<T> {
  readonly data: Accessor<T | undefined>;
  readonly errorMessage: Accessor<string | undefined>;
  readonly loading: Accessor<boolean>;
  // While true, a read of the data throws the error of the request.
  readonly failed: Accessor<boolean>;
  readonly updatedAt: Accessor<Date | undefined>;
  readonly reload: () => void;
}

export interface PagedFetchState<T> extends FetchState<T> {
  readonly hasNextPage: Accessor<boolean>;
  readonly pageCount: Accessor<number>;
  readonly fetchNextPage: () => void;
}

export interface PageJoining<T> {
  readonly readNextCursor: (page: T) => string | undefined;
  readonly joinPages: (shown: T, page: T) => T;
}

interface ReplaceableFetchState<T> extends FetchState<T> {
  readonly replaceData: (data: T) => void;
}

// A key that changes within the same subject keeps the last answer shown until its own lands,
// so what else follows the change waits for none of it. Any other change holds its readers.
export function createFetch<K, T>(
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K, signal: AbortSignal) => Promise<T>,
  live: Accessor<boolean> = () => false,
  subject: Accessor<unknown> = key,
): ReplaceableFetchState<T> {
  return createSelectedFetch(queryName, key, fetcher, live, subject, (answer) => answer);
}

// The store of a query tracks each value of its answer. A whole answer reaches the store
// inside a function, which no store looks into, so a reader of many of its values, such as
// a chart, subscribes to the answer once and not to each value.
export function createWholeFetch<K, T>(
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K, signal: AbortSignal) => Promise<T>,
  live: Accessor<boolean> = () => false,
  subject: Accessor<unknown> = key,
): ReplaceableFetchState<T> {
  let carried: { readonly answer: T; readonly carrier: () => T } | undefined;
  const carryWhole = (answer: T) => {
    if (carried?.answer !== answer) carried = { answer, carrier: () => answer };
    return carried.carrier;
  };
  const fetched = createSelectedFetch(queryName, key, fetcher, live, subject, carryWhole);
  return { ...fetched, data: () => fetched.data()?.() };
}

export function createPagedFetch<K, T>(
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K, after: string | undefined, signal: AbortSignal) => Promise<T>,
  pageJoining: PageJoining<T> | undefined,
  live: Accessor<boolean> = () => false,
  subject: Accessor<unknown> = key,
): PagedFetchState<T> {
  const requestKeyByContent = memoizeKeyByContent(key);
  const queryClient = useQueryClient();
  const keeper = createSubjectKeeper(subject, (data: InfiniteData<T, string | undefined>) => data);
  const query = useInfiniteQuery(() => {
    const requestKey = requestKeyByContent();
    const isLive = live();
    // A refresh reads every loaded page again, so a live list keeps its own single page.
    const queryKey = [queryName, requestKey, isLive];
    const { startRequest, selectAnswer, readKeptAnswer } = keeper();
    if (startRequest(requestKey)) dropUnwatchedAnswer(queryClient, queryKey);
    return {
      queryKey,
      queryFn: ({ pageParam, signal }) => fetcher(requestKey, pageParam, signal),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (page: T) => (isLive ? undefined : pageJoining?.readNextCursor(page)),
      select: selectAnswer,
      placeholderData: readKeptAnswer,
      refetchInterval: isLive ? LIVE_RELOAD_MS : false,
      refetchOnMount: isOnlyReaderOfKey,
    };
  });
  const answered = createMemo((wasAnswered) => wasAnswered === true || query.isSuccess);
  const updatedAt = createMemo<Date | undefined>((previous) =>
    query.dataUpdatedAt === 0 ? previous : new Date(query.dataUpdatedAt),
  );
  // A new key leaves the pages undefined until its first page lands.
  const readPages = (): ReadonlyArray<T> => {
    const data: InfiniteData<T> | undefined = answered() ? query.data : undefined;
    return data?.pages ?? [];
  };
  const joinedPages = createMemo(() => {
    const [firstPage, ...nextPages] = readPages();
    return firstPage && pageJoining
      ? nextPages.reduce(pageJoining.joinPages, firstPage)
      : firstPage;
  });
  return {
    data: joinedPages,
    errorMessage: () => (!answered() || query.isRefetchError ? query.error?.message : undefined),
    loading: () => query.isFetching || isPending(() => query.data),
    failed: () => query.isLoadingError,
    updatedAt,
    reload: () => void query.refetch(),
    hasNextPage: () => query.hasNextPage,
    pageCount: () => readPages().length,
    fetchNextPage: () => void query.fetchNextPage(),
  };
}

// A refresh reads every page a list holds, so a list nobody shows keeps its first page only,
// and showing it again reads one page.
export function trimUnwatchedListsToFirstPage(queryClient: QueryClient): void {
  queryClient.getQueryCache().subscribe((event) => {
    // A page still loading when the list left lands after it, so its update trims again.
    if (event.type !== "observerRemoved" && event.type !== "updated") return;
    const { query } = event;
    if (query.getObserversCount() > 0) return;
    // The observer leaves while Solid disposes the page, so the write waits until it is done.
    setTimeout(() => {
      const data: unknown = query.state.data;
      const isUnwatchedAndIdle =
        query.getObserversCount() === 0 && query.state.fetchStatus === "idle";
      if (!isUnwatchedAndIdle || !isInfiniteData(data) || data.pages.length < 2) return;
      queryClient.setQueryData(
        query.queryKey,
        { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
        { updatedAt: query.state.dataUpdatedAt },
      );
    }, 0);
  });
}

// Solid holds every query that starts reloading in the same flush until the slowest answer
// lands, so each one starts in a flush of its own.
export function reloadShownQueriesOnFocus(queryClient: QueryClient): void {
  focusManager.subscribe((isFocused) => {
    if (!isFocused) return;
    for (const { queryKey } of queryClient.getQueryCache().findAll({ type: "active" })) {
      void queryClient.refetchQueries({ queryKey, exact: true }, { cancelRefetch: false });
      flush();
    }
  });
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// The placeholder of a query may be no bare type parameter, which could stand for a function.
interface CachedAnswer<T> {
  readonly answer: T;
}

function createSelectedFetch<K, T, S>(
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K, signal: AbortSignal) => Promise<T>,
  live: Accessor<boolean>,
  subject: Accessor<unknown>,
  select: (answer: T) => S,
): FetchState<S> & Pick<ReplaceableFetchState<T>, "replaceData"> {
  const queryClient = useQueryClient();
  const requestKeyByContent = memoizeKeyByContent(key);
  const keeper = createSubjectKeeper(subject, (cached: CachedAnswer<T>) => select(cached.answer));
  const query = useQuery(() => {
    const requestKey = requestKeyByContent();
    const queryKey = [queryName, requestKey];
    const { startRequest, selectAnswer, readKeptAnswer } = keeper();
    if (startRequest(requestKey)) dropUnwatchedAnswer(queryClient, queryKey);
    return {
      queryKey,
      queryFn: async ({ signal }): Promise<CachedAnswer<T>> => ({
        answer: await fetcher(requestKey, signal),
      }),
      select: selectAnswer,
      placeholderData: readKeptAnswer,
      refetchInterval: live() ? LIVE_RELOAD_MS : false,
      refetchOnMount: isOnlyReaderOfKey,
    };
  });
  const answered = createMemo((wasAnswered) => wasAnswered === true || query.isSuccess);
  const updatedAt = createMemo<Date | undefined>((previous) =>
    query.dataUpdatedAt === 0 ? previous : new Date(query.dataUpdatedAt),
  );
  return {
    data: () => (answered() ? query.data : undefined),
    errorMessage: () => (!answered() || query.isRefetchError ? query.error?.message : undefined),
    loading: () => query.isFetching || isPending(() => query.data),
    failed: () => query.isLoadingError,
    updatedAt,
    reload: () => void query.refetch(),
    replaceData: (data) => {
      const cached: CachedAnswer<T> = { answer: data };
      queryClient.setQueryData([queryName, requestKeyByContent()], cached);
    },
  };
}

interface AnswerKeeper<T, S> {
  readonly startRequest: (requestKey: unknown) => boolean;
  readonly selectAnswer: (answer: T) => S;
  readonly readKeptAnswer: () => T | undefined;
}

// Each subject has a keeper of its own, so an answer that lands after the subject changed
// stays with the subject it answers.
function createSubjectKeeper<T, S>(
  subject: Accessor<unknown>,
  select: (answer: T) => S,
): Accessor<AnswerKeeper<T, S>> {
  const subjectByContent = memoizeKeyByContent(subject);
  return createMemo(() => {
    subjectByContent();
    return createAnswerKeeper(select);
  });
}

function createAnswerKeeper<T, S>(select: (answer: T) => S): AnswerKeeper<T, S> {
  let startedKey: unknown;
  let keptAnswer: T | undefined;
  return {
    startRequest: (requestKey) => {
      const replacesRequest = startedKey !== undefined && startedKey !== requestKey;
      startedKey = requestKey;
      return replacesRequest;
    },
    selectAnswer: (answer) => {
      keptAnswer = answer;
      return select(answer);
    },
    readKeptAnswer: () => keptAnswer,
  };
}

// Every query that returns to a cached answer reloads in the same flush, and Solid holds them
// all until the slowest lands. Without the cached answer each one keeps the last it showed.
function dropUnwatchedAnswer(queryClient: QueryClient, queryKey: QueryKey): void {
  queryClient.removeQueries({
    queryKey,
    exact: true,
    predicate: (query) => query.getObserversCount() === 0 && query.state.data !== undefined,
  });
}

function memoizeKeyByContent<K>(key: Accessor<K>): Accessor<K> {
  return createMemo(key, { equals: (shown, next) => hashKey([shown]) === hashKey([next]) });
}

// A reader joining a key another one shows keeps that answer, since a reload would hold
// whatever mounted it until the reload lands.
function isOnlyReaderOfKey(query: Pick<Query, "getObserversCount">): boolean {
  return query.getObserversCount() === 1;
}

function isInfiniteData(data: unknown): data is InfiniteData<unknown> {
  return (
    typeof data === "object" &&
    data !== null &&
    "pages" in data &&
    Array.isArray(data.pages) &&
    "pageParams" in data &&
    Array.isArray(data.pageParams)
  );
}
