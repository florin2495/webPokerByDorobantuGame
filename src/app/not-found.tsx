export default function NotFound() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-lg font-semibold">Page not found.</p>
      <a href="/pokerbydorobantu" className="rounded-lg bg-white px-4 py-2 font-semibold text-rose-950">
        Back to the game
      </a>
    </main>
  );
}
