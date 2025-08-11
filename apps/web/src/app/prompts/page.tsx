import Link from "next/link";
import { listPrompts } from "@prompt-vc/core";

export default async function PromptsPage() {
  let prompts: Awaited<ReturnType<typeof listPrompts>> = [];
  try {
    prompts = await listPrompts(process.cwd());
  } catch (err) {
    return (
      <div className="max-w-2xl mx-auto py-10">
        <h1 className="text-2xl font-semibold mb-4">Prompts</h1>
        <div className="rounded border p-4 bg-red-50 text-red-800">
          <p className="mb-2">Prompt store not initialized.</p>
          <p className="text-sm opacity-80">Run <code>npm run build</code> then initialize with <code>node packages/cli/dist/index.js init</code> in the repo root and add some files (e.g., <code>node packages/cli/dist/index.js add promptA.txt</code>).</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-10">
      <h1 className="text-2xl font-semibold mb-6">Prompts</h1>
      {prompts.length === 0 ? (
        <p className="text-gray-600">No prompts tracked yet.</p>
      ) : (
        <ul className="space-y-3">
          {prompts.map((p) => (
            <li key={p.id} className="rounded border p-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-sm text-gray-800">{p.path}</div>
                  <div className="text-xs text-gray-500">{new Date(p.createdAt).toLocaleString()}</div>
                </div>
                <Link
                  className="text-blue-600 hover:underline text-sm"
                  href={`/prompts/${p.id.slice(0, 16)}`}
                >
                  View
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}



