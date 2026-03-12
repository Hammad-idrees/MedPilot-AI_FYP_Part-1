export function AuthSplitLayout({ left, right }) {
  return (
    <div className="min-h-screen bg-(--bg)">
      <div className="grid min-h-screen w-full grid-cols-1 md:grid-cols-2">
        <div className="flex items-center justify-center bg-white px-4 py-10 md:px-12 lg:px-16">
          <div className="w-full max-w-md">{left}</div>
        </div>

        <div className="relative hidden overflow-hidden md:block">
          {right}
        </div>
      </div>
    </div>
  );
}

