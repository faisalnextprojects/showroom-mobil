const SHIMMER =
  "relative overflow-hidden bg-line before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent";

interface SkeletonProps {
  className?: string;
}

function Skeleton({ className = "" }: SkeletonProps) {
  return <div aria-hidden="true" className={`${SHIMMER} ${className}`} />;
}

const BREADCRUMB_WIDTHS = ["w-14", "w-16", "w-32"];
const THUMBNAILS = [0, 1, 2, 3];
const QUICK_SPECS = [0, 1, 2, 3, 4];
const FULL_SPECS = [0, 1, 2, 3, 4, 5, 6, 7];
const PHOTOS = [0, 1, 2, 3, 4, 5];
const DESCRIPTION_LINES = ["w-full", "w-full", "w-5/6", "w-2/3"];
const NAV_LINKS = [0, 1, 2];

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat detail kendaraan"
      className="min-h-screen bg-surface"
    >
      {/* Top section */}
      <div className="bg-primary pb-10 pt-20 sm:pt-24 lg:pt-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 py-4">
            {BREADCRUMB_WIDTHS.map((width, index) => (
              <div key={width} className="flex items-center gap-2">
                <Skeleton className={`h-3.5 ${width}`} />
                {index < BREADCRUMB_WIDTHS.length - 1 && (
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Gallery */}
            <section className="space-y-3 lg:col-span-7">
              <Skeleton className="aspect-[16/10] w-full" />
              <div className="flex gap-2">
                {THUMBNAILS.map((item) => (
                  <Skeleton key={item} className="aspect-[4/3] w-20" />
                ))}
              </div>
            </section>

            {/* Info */}
            <section className="space-y-5 lg:col-span-5">
              {/* Title */}
              <div className="space-y-2">
                <Skeleton className="h-6 w-40 sm:h-7" />
                <Skeleton className="h-8 w-5/6 sm:h-9" />
              </div>

              {/* Price */}
              <div className="flex items-stretch border-2 border-line">
                <div className="flex flex-1 flex-wrap items-baseline gap-x-3 gap-y-2 px-4 py-3">
                  <Skeleton className="h-8 w-44" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="w-20 shrink-0" />
              </div>

              {/* Quick specs */}
              <div>
                {QUICK_SPECS.map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0"
                  >
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="hidden space-y-3 lg:block">
                <Skeleton className="mx-auto h-5 w-56" />
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Detail section */}
      <div className="pb-28 pt-10 lg:pb-20 lg:pt-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Section nav */}
          <div className="hidden space-y-4 lg:col-span-2 lg:block">
            {NAV_LINKS.map((item) => (
              <Skeleton key={item} className="h-4 w-24" />
            ))}
          </div>

          {/* Description & photos */}
          <div className="space-y-12 lg:col-span-6">
            <section className="space-y-4">
              <div className="border-b border-line pb-3">
                <Skeleton className="h-7 w-40" />
              </div>
              <div className="space-y-2.5">
                {DESCRIPTION_LINES.map((width, index) => (
                  <Skeleton key={index} className={`h-4 ${width}`} />
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <div className="border-b border-line pb-3">
                <Skeleton className="h-7 w-32" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PHOTOS.map((item) => (
                  <Skeleton key={item} className="aspect-[4/3] w-full" />
                ))}
              </div>
            </section>
          </div>

          {/* Specifications */}
          <aside className="lg:col-span-4">
            <div className="bg-primary">
              <div className="flex justify-center border-b border-line px-5 py-5">
                <Skeleton className="h-8 w-48" />
              </div>
              <div className="px-5 pb-4">
                {FULL_SPECS.map((item) => (
                  <div
                    key={item}
                    className="space-y-2 border-b border-line py-3 last:border-b-0"
                  >
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-5 w-36" />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 flex gap-2 border-t border-line bg-primary p-3 lg:hidden">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 flex-1" />
      </div>
    </main>
  );
}
