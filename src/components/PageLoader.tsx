/**
 * Shown only on the very first visit to a page whose code has not downloaded yet.
 * A thin bar at the top instead of a full-screen spinner, so the screen doesn't flash.
 */
export const PageLoader = () => (
  <div role="status" aria-label="Loading page" className="fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-primary/15">
    <span className="block h-full w-1/3 bg-primary animate-page-loader" />
  </div>
);

export default PageLoader;
