import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Download,
  ExternalLink,
  Library,
  Loader2,
  Search,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  BOOK_CATEGORIES,
  BookCategoryId,
  CURATED_ISLAMIC_BOOKS,
  IslamicBookItem,
  resolveArchiveBookLinks,
  searchIslamicBooks,
} from '../utils/islamicBooksApi';
import {
  deleteDownloadedBook,
  downloadBookPdfAndStore,
  DownloadedBookRecord,
  formatBookSizeArabic,
  getAllDownloadedBooks,
  getDownloadedBook,
} from '../utils/islamicBooksDb';

interface IslamicBooksViewProps {
  onNotify?: (msg: string) => void;
}

export function IslamicBooksView({ onNotify }: IslamicBooksViewProps) {
  const [subMode, setSubMode] = useState<'explore' | 'downloaded'>('explore');
  const [category, setCategory] = useState<BookCategoryId>('all');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<IslamicBookItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searching, setSearching] = useState(false);

  const [downloadedBooks, setDownloadedBooks] = useState<DownloadedBookRecord[]>([]);
  const [selectedBook, setSelectedBook] = useState<IslamicBookItem | null>(null);
  const [resolvingBook, setResolvingBook] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // In-app PDF / Archive Reader state
  const [readerOpen, setReaderOpen] = useState<{
    title: string;
    author: string;
    src: string;
    isOfflineBlob: boolean;
  } | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const refreshDownloaded = () => {
    void getAllDownloadedBooks().then(setDownloadedBooks);
  };

  useEffect(() => {
    refreshDownloaded();
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const downloadedIds = useMemo(
    () => new Set(downloadedBooks.map((b) => b.id)),
    [downloadedBooks]
  );

  const handleSearch = async (term: string, catOverride?: BookCategoryId) => {
    const activeCat = catOverride ?? category;
    setQuery(term);
    if (!term.trim() && activeCat === 'all') {
      setHasSearched(false);
      setResults([]);
      return;
    }

    setSearching(true);
    setHasSearched(true);
    try {
      const found = await searchIslamicBooks(term, activeCat);
      setResults(found);
      if (found.length === 0) {
        onNotify?.('لم يتم العثور على كتب مطابقة — جرّب كلمة بحث أقصر.');
      }
    } catch {
      onNotify?.('تعذّر البحث في مكتبات الكتب حالياً — يمكنك قراءة كتبك المحمّلة.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectBook = async (book: IslamicBookItem) => {
    setSelectedBook(book);
    if (book.pdfUrl && book.readerUrl) return;
    if (!book.archiveIdentifier && book.source === 'openlibrary') return;

    setResolvingBook(true);
    try {
      const resolved = await resolveArchiveBookLinks(
        book.archiveIdentifier || book.title,
        book.title
      );
      setSelectedBook((prev) =>
        prev && prev.id === book.id
          ? {
              ...prev,
              archiveIdentifier: resolved.identifier ?? prev.archiveIdentifier,
              readerUrl: resolved.readerUrl ?? prev.readerUrl,
              pdfUrl: resolved.pdfUrl ?? prev.pdfUrl,
            }
          : prev
      );
    } finally {
      setResolvingBook(false);
    }
  };

  const openBookInReader = async (book: IslamicBookItem) => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    // Prefer offline IndexedDB PDF blob when already downloaded
    const saved = await getDownloadedBook(book.id);
    if (saved?.blob) {
      const url = URL.createObjectURL(saved.blob);
      blobUrlRef.current = url;
      setReaderOpen({
        title: book.title,
        author: book.author,
        src: url,
        isOfflineBlob: true,
      });
      return;
    }

    // Resolve live archive embed reader URL if needed
    let targetReader = book.readerUrl;
    if (!targetReader && book.archiveIdentifier) {
      setResolvingBook(true);
      try {
        const resolved = await resolveArchiveBookLinks(book.archiveIdentifier, book.title);
        targetReader = resolved.readerUrl;
      } finally {
        setResolvingBook(false);
      }
    }

    if (!targetReader) {
      onNotify?.('عارض الكتاب غير متاح حالياً — جرّب تنزيل الكتاب بصيغة PDF.');
      return;
    }

    setReaderOpen({
      title: book.title,
      author: book.author,
      src: targetReader,
      isOfflineBlob: false,
    });
  };

  const handleDownloadBookPdf = async (book: IslamicBookItem) => {
    setDownloadingId(book.id);
    try {
      let pdfUrl = book.pdfUrl;
      let readerUrl = book.readerUrl;
      if (!pdfUrl && book.archiveIdentifier) {
        const resolved = await resolveArchiveBookLinks(book.archiveIdentifier, book.title);
        pdfUrl = resolved.pdfUrl;
        readerUrl = resolved.readerUrl ?? readerUrl;
      }

      const { storedBlob } = await downloadBookPdfAndStore({
        id: book.id,
        title: book.title,
        author: book.author,
        categoryLabel: book.categoryLabel,
        year: book.year,
        source: book.source,
        pdfUrl,
        readerUrl,
        coverUrl: book.coverUrl,
      });
      refreshDownloaded();
      onNotify?.(
        storedBlob
          ? `تم تنزيل «${book.title}» بصيغة PDF في كتبي المحمّلة`
          : `أُضيف «${book.title}» إلى كتبي المحمّلة`
      );
    } catch {
      onNotify?.('تعذّر تنزيل ملف PDF حالياً — تحقق من الاتصال بالإنترنت.');
    } finally {
      setDownloadingId(null);
    }
  };

  // ──────────────── FULL IN-APP READER VIEW ────────────────
  if (readerOpen) {
    return (
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#e2ebe7]">
          <button
            type="button"
            onClick={() => {
              if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current);
                blobUrlRef.current = null;
              }
              setReaderOpen(null);
            }}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-[#eef5f2] px-3 py-1.5 text-xs font-bold text-[#0d4f3c]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <span>إغلاق القارئ</span>
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-xs font-bold text-[#0d4f3c]">
              {readerOpen.title}
            </p>
            <p className="truncate text-[10px] text-[#566b63]">
              {readerOpen.isOfflineBlob ? 'قراءة أوفلاين من جهازك' : readerOpen.author}
            </p>
          </div>

          {!readerOpen.isOfflineBlob && (
            <a
              href={readerOpen.src}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح في نافذة مستقلة"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#faf4e4] text-[#7c5c12]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#e2ebe7]">
          <iframe
            src={readerOpen.src}
            title={readerOpen.title}
            className="h-[58dvh] w-full border-0 bg-[#f6f8f7]"
            allowFullScreen
          />
        </div>
      </section>
    );
  }

  // ──────────────── BOOK DETAILS / ACTION PANEL ────────────────
  if (selectedBook) {
    const isSaved = downloadedIds.has(selectedBook.id);
    const isDownloading = downloadingId === selectedBook.id;

    return (
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setSelectedBook(null)}
          className="flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#0d4f3c] shadow-sm"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span>العودة لموسوعة الكتب</span>
        </button>

        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#e2ebe7]">
          <div className="flex items-start gap-3">
            {selectedBook.coverUrl ? (
              <img
                src={selectedBook.coverUrl}
                alt={selectedBook.title}
                referrerPolicy="no-referrer"
                className="h-24 w-16 shrink-0 rounded-xl bg-[#eef5f2] object-cover shadow-sm"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#0d4f3c] to-[#176e56] text-[#f3dc9a] shadow-sm">
                <BookOpen className="h-7 w-7" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-md bg-[#eef6f2] px-2 py-0.5 text-[10px] font-bold text-[#146c53]">
                {selectedBook.categoryLabel}
              </span>
              <h3 className="mt-1 text-base font-bold leading-snug text-[#0d4f3c]">
                {selectedBook.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#566b63]">
                {selectedBook.author}
                {selectedBook.year ? ` · ${selectedBook.year}` : ''}
              </p>
              <p className="mt-1 text-[10.5px] font-medium text-[#8c6918]">
                المصدر:{' '}
                {selectedBook.source === 'openlibrary'
                  ? 'Open Library'
                  : 'Internet Archive'}
              </p>
            </div>
          </div>

          {selectedBook.description && (
            <p className="mt-3 rounded-2xl bg-[#f8fbf9] p-3 text-xs leading-relaxed text-[#334c43]">
              {selectedBook.description}
            </p>
          )}

          <div className="mt-4 space-y-2">
            <button
              type="button"
              disabled={resolvingBook}
              onClick={() => void openBookInReader(selectedBook)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#0d4f3c] text-xs font-bold text-white shadow-sm active:scale-[0.98] disabled:opacity-60"
            >
              {resolvingBook ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isSaved
                  ? 'قراءة الكتاب أوفلاين داخل التطبيق'
                  : 'قراءة الكتاب مباشرة داخل التطبيق'}
              </span>
            </button>

            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void handleDownloadBookPdf(selectedBook)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#faf4e4] text-xs font-bold text-[#7c5c12] ring-1 ring-[#e6d5a3] active:scale-[0.98] disabled:opacity-60"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>جارٍ تنزيل ملف PDF وحفظه أوفلاين...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isSaved
                      ? 'محفوظ في «كتبي المحمّلة» (تحديث النسخة)'
                      : 'تنزيل الكتاب PDF (يعمل بدون نت)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Group curated books by category for default home display
  const curatedByCategory = useMemo(() => {
    const groups = BOOK_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => ({
      cat,
      items: CURATED_ISLAMIC_BOOKS.filter((b) => b.category === cat.id),
    }));
    return groups.filter((g) => g.items.length > 0);
  }, []);

  return (
    <section className="space-y-3">
      {/* Header Banner */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-bl from-[#0d4f3c] to-[#146c53] px-4 py-3 text-white shadow-sm">
        <div>
          <h2 className="text-sm font-bold">موسوعة الكتب الإسلامية</h2>
          <p className="mt-0.5 text-[11px] text-white/85">
            بحث عالمي عبر Internet Archive و Open Library وقراءة وتنزيل PDF
          </p>
        </div>
        <Library className="h-6 w-6 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
      </div>

      {/* Mode Switcher: Explore | My Downloaded Books */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setSubMode('explore')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${
            subMode === 'explore'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#556b63]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>استكشاف الكتب</span>
        </button>
        <button
          type="button"
          onClick={() => setSubMode('downloaded')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${
            subMode === 'downloaded'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#556b63]'
          }`}
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>كتبي المحمّلة ({downloadedBooks.length})</span>
        </button>
      </div>

      {/* ───── MODE A: DOWNLOADED OFFLINE BOOKS ───── */}
      {subMode === 'downloaded' ? (
        downloadedBooks.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-[#e4ece8]">
            <Download className="mx-auto h-7 w-7 text-[#8ea19a]" aria-hidden="true" />
            <p className="mt-2 text-xs font-bold text-[#0d4f3c]">
              لا توجد كتب محمّلة بعد
            </p>
            <p className="mt-1 text-[11px] text-[#60766e]">
              اختر أي كتاب من «استكشاف الكتب» واضغط «تنزيل الكتاب PDF» ليُحفظ هنا للعمل بدون إنترنت.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {downloadedBooks.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e4ece8]"
              >
                <button
                  type="button"
                  onClick={() =>
                    void openBookInReader({
                      id: item.id,
                      title: item.title,
                      author: item.author,
                      category: 'dawah',
                      categoryLabel: item.categoryLabel,
                      year: item.year,
                      source: item.source,
                      pdfUrl: item.pdfUrl,
                      readerUrl: item.readerUrl,
                      coverUrl: item.coverUrl,
                    })
                  }
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-[#f3dc9a]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0d4f3c]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-[#5e736b]">
                      {item.author} · {formatBookSizeArabic(item.sizeBytes)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="حذف الكتاب"
                  onClick={() => {
                    void deleteDownloadedBook(item.id).then(() => {
                      refreshDownloaded();
                      onNotify?.('تم حذف الكتاب من كتبي المحمّلة');
                    });
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fff3f1] text-[#b42318]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ───── MODE B: EXPLORE & GLOBAL SEARCH ───── */
        <div className="space-y-3">
          {/* Search Bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a7f77]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSearch(query);
                }}
                placeholder="ابحث عن أي كتاب (تفسير ابن كثير، الرحيق المختوم...)"
                className="h-10 w-full rounded-2xl bg-white pr-9 pl-8 text-xs text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setHasSearched(false);
                    setResults([]);
                  }}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-[#6a7f77]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              disabled={searching}
              onClick={() => void handleSearch(query)}
              className="flex h-10 shrink-0 items-center justify-center rounded-2xl bg-[#0d4f3c] px-4 text-xs font-bold text-white disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                'بحث'
              )}
            </button>
          </div>

          {/* Category Quick Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
            {BOOK_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    if (cat.id === 'all' && !query.trim()) {
                      setHasSearched(false);
                      setResults([]);
                    } else {
                      void handleSearch(query, cat.id);
                    }
                  }}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0d4f3c] text-white'
                      : 'bg-[#faf4e4] text-[#7c5c12] ring-1 ring-[#e6d5a3]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Live Search Results */}
          {hasSearched ? (
            searching ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-10 text-xs font-semibold text-[#0d4f3c]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>جارٍ البحث في Internet Archive و Open Library...</span>
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-[#e4ece8]">
                <p className="text-xs font-bold text-[#0d4f3c]">
                  لم نجد كتباً مطابقة لبحثك
                </p>
                <p className="mt-1 text-[11px] text-[#60766e]">
                  جرّب البحث باسم الكتاب فقط أو اسم المؤلف بالعربية.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="px-1 text-[11px] font-semibold text-[#566b63]">
                  نتائج البحث ({results.length})
                </p>
                {results.map((book) => {
                  const isSaved = downloadedIds.has(book.id);
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => void handleSelectBook(book)}
                      className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-right shadow-sm ring-1 ring-[#e4ece8] transition-colors hover:bg-[#f4faf7]"
                    >
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-10 shrink-0 rounded-lg bg-[#eef5f2] object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eef5f2] text-[#0d4f3c]">
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-xs font-bold text-[#0d4f3c]">
                            {book.title}
                          </p>
                          {isSaved && (
                            <span className="rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                              محمّل
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-[#5e736b]">
                          {book.author}
                          {book.year ? ` · ${book.year}` : ''}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold text-[#8c6918]">
                          {book.categoryLabel} ·{' '}
                          {book.source === 'openlibrary'
                            ? 'Open Library'
                            : 'Internet Archive'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            /* Curated Recommendations Grouped by Category */
            <div className="space-y-4">
              {curatedByCategory.map(({ cat, items }) => (
                <div key={cat.id} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold text-[#0d4f3c]">{cat.label}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(cat.id);
                        void handleSearch('', cat.id);
                      }}
                      className="text-[10.5px] font-bold text-[#146c53] hover:underline"
                    >
                      عرض المزيد ←
                    </button>
                  </div>
                  <div className="space-y-2">
                    {items.map((book) => {
                      const isSaved = downloadedIds.has(book.id);
                      return (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() => void handleSelectBook(book)}
                          className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-right shadow-sm ring-1 ring-[#e4ece8] transition-colors hover:bg-[#f4faf7]"
                        >
                          <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#0d4f3c] to-[#176e56] text-[#f3dc9a]">
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs font-bold text-[#0d4f3c]">
                                {book.title}
                              </p>
                              {isSaved && (
                                <span className="rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                                  محمّل
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[10.5px] text-[#5e736b]">
                              {book.author}
                            </p>
                            {book.description && (
                              <p className="mt-0.5 line-clamp-1 text-[10.5px] text-[#6d827a]">
                                {book.description}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
